import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { findTopic, getDrillLevels, TOPIC_GROUPS, topicGroup, topicNumber, type DrillSentence, type TopicGroup } from "../data/drill";
import CopyButton from "../components/CopyButton";
import GenderButton from "../components/GenderButton";
import TransButton from "../components/TransButton";
import { SentenceStar } from "../components/SentenceTools";
import { markRead } from "../lib/lastRead";
import { loadSettings } from "../lib/storage";
import Furigana from "../components/Furigana";
import { loadPhraseStars } from "../lib/speakingProgress";
import { loadNoteStars } from "../data/notes";
import { starredSentences } from "../data/starPool";
import type { Lang } from "../lib/language";
import { addDailyCount, gradeCard, isDue, loadDrill, today, type DrillMode } from "../lib/drillProgress";
import { canRecognize, chunkSentence, listenOnce, micErrorText, scoreSpeech, speak, stopSpeaking, type ListenHandle } from "../lib/speech";
import { recordAction } from "../lib/streak";

const SESSION_SIZE = 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQueue(lang: Lang, level: string, topicId: string | null, group: TopicGroup | null): DrillSentence[] {
  const cards = loadDrill();
  const day = today();
  const stars = topicId?.startsWith("note-star-") ? loadNoteStars() : null;
  const spStars = topicId === "sp-star" ? loadPhraseStars() : null;
  const pool = topicId === `star-${lang}`
    ? starredSentences(lang)
    : stars
    ? (findTopic(lang, `note-${lang}`)?.topic.sentences ?? []).filter((s) => stars.has(s.id.replace(/^note-/, "").replace(/-ex$/, "")))
    : spStars
    ? getDrillLevels(lang).flatMap((l) => l.topics).filter((t) => t.id.startsWith("sp-") || t.id.startsWith("sc-")).flatMap((t) => t.sentences).filter((s) => spStars.has(s.id))
    : topicId?.endsWith("*")
    ? getDrillLevels(lang).flatMap((l) => l.topics).filter((t) => t.id.startsWith(topicId.slice(0, -1))).flatMap((t) => t.sentences)
    : topicId
    ? findTopic(lang, topicId)?.topic.sentences ?? []
    : getDrillLevels(lang).find((l) => l.level === level)?.topics.filter((t) => !group || topicGroup(t.id) === group).flatMap((t) => t.sentences) ?? [];
  const due = pool.filter((s) => isDue(cards[s.id], day));
  const fresh = pool.filter((s) => !cards[s.id]);
  const q = due.slice(0, SESSION_SIZE);
  for (const s of fresh) {
    if (q.length >= SESSION_SIZE) break;
    q.push(s);
  }
  if (q.length < SESSION_SIZE) {
    const rest = shuffle(pool.filter((s) => !q.includes(s))).sort((a, b) => (cards[a.id]?.box ?? 0) - (cards[b.id]?.box ?? 0));
    q.push(...rest.slice(0, SESSION_SIZE - q.length));
  }
  return q;
}

function SpeakerIcon() {
  return (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
    </svg>
  );
}

function scoreLabel(score: number, lang: Lang): { text: string; color: string } {
  const [hi, mid] = lang === "ja" ? [75, 50] : [85, 60];
  if (score >= hi) return { text: "🎉 很標準！", color: "text-emerald-600 dark:text-emerald-400" };
  if (score >= mid) return { text: "👍 差不多了", color: "text-blue-600 dark:text-blue-400" };
  return { text: "💪 再試一次", color: "text-orange-500" };
}

// ── One card ────────────────────────────────────────────────────────────────

function DrillCard({
  s,
  lang,
  mode: requestedMode,
  onGrade,
}: {
  s: DrillSentence;
  lang: Lang;
  mode: DrillMode;
  onGrade: (ok: boolean) => void;
}) {
  const [chunks] = useState(() => chunkSentence(s.text, lang));
  const mode: DrillMode = requestedMode === "order" && chunks.length < 3 ? "speak" : requestedMode;
  const [shuffled] = useState(() => {
    if (chunks.length < 3) return [];
    let sh = shuffle(chunks.map((c, i) => ({ c, i })));
    for (let k = 0; k < 5 && sh.every((x, idx) => x.i === idx); k++) sh = shuffle(sh);
    return sh;
  });
  const [picked, setPicked] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<{ score: number; best: string } | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const handleRef = useRef<ListenHandle | null>(null);
  const mic = canRecognize();

  useEffect(() => {
    if (mode === "listen") {
      const t = setTimeout(() => speak(s.text, lang), 300);
      return () => clearTimeout(t);
    }
  }, [mode, s.text, lang]);

  useEffect(() => () => handleRef.current?.stop(), []);

  const play = (rate = 0.9) => speak(s.text, lang, rate);

  const reveal = () => {
    setRevealed(true);
    play();
  };

  const startMic = () => {
    if (listening) {
      handleRef.current?.stop();
      return;
    }
    stopSpeaking();
    setMicError(null);
    setListening(true);
    const h = listenOnce(lang);
    handleRef.current = h;
    h.result
      .then((alts) => {
        if (alts.length === 0) {
          setMicError("沒聽到聲音，再說一次看看");
          return;
        }
        setHeard(scoreSpeech(alts, s.text, lang));
        if (!revealed) {
          setRevealed(true);
          play();
        }
      })
      .catch((e: Error) => {
        setMicError(micErrorText(e.message));
      })
      .finally(() => setListening(false));
  };

  const pickChunk = (k: number) => {
    if (revealed) return;
    const next = [...picked, k];
    setPicked(next);
    if (next.length === shuffled.length) {
      setRevealed(true);
      play();
    }
  };

  const orderCorrect =
    mode === "order" && picked.length === shuffled.length && picked.every((k, idx) => shuffled[k].i === idx);

  return (
    <div>
      {/* Prompt */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 text-center min-h-[9rem] flex flex-col items-center justify-center">
        {mode === "listen" && !revealed ? (
          <>
            <button
              onClick={() => play()}
              className="w-16 h-16 rounded-full bg-blue-500 text-white flex items-center justify-center tap-active shadow"
              aria-label="再聽一次"
            >
              <SpeakerIcon />
            </button>
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">聽完跟著說一次</p>
            <button onClick={() => play(0.6)} className="mt-1 text-xs text-gray-400 tap-active">🐢 慢速</button>
          </>
        ) : (
          <>
            <p className="text-xs text-gray-400 mb-1">{mode === "order" ? "把這句話排出來" : lang === "de" ? "用德文怎麼說？" : "用日文怎麼說？"}</p>
            <p className="text-xl font-bold text-gray-900 dark:text-gray-50 leading-relaxed">{s.zh}</p>
          </>
        )}
      </div>

      {/* Order mode: chunks */}
      {mode === "order" && (
        <div className="mt-4">
          <div className="min-h-[3.25rem] flex flex-wrap gap-2 p-2 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600">
            {picked.map((k, idx) => (
              <button
                key={idx}
                onClick={() => !revealed && setPicked(picked.slice(0, idx))}
                className={`px-3 py-1.5 rounded-lg text-base font-medium ${
                  revealed
                    ? shuffled[k].i === idx
                      ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200"
                      : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
                    : "bg-blue-500 text-white"
                }`}
              >
                {shuffled[k].c}
              </button>
            ))}
          </div>
          {!revealed && (
            <div className="mt-3 flex flex-wrap gap-2">
              {shuffled.map((x, k) =>
                picked.includes(k) ? (
                  <span key={k} className="px-3 py-1.5 rounded-lg text-base invisible">{x.c}</span>
                ) : (
                  <button
                    key={k}
                    onClick={() => pickChunk(k)}
                    className="px-3 py-1.5 rounded-lg text-base font-medium bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-50 tap-active"
                  >
                    {x.c}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      )}

      {/* Mic + reveal */}
      {mode !== "order" && (
        <div className="mt-4 flex gap-3">
          {mic && (
            <button
              onClick={startMic}
              className={`flex-1 py-3.5 rounded-xl font-bold tap-active transition-colors ${
                listening ? "bg-red-500 text-white animate-pulse" : "bg-gray-900 dark:bg-gray-50 text-white dark:text-gray-900"
              }`}
            >
              {listening ? "● 聆聽中…（點一下結束）" : heard ? "🎤 再說一次" : "🎤 開口說"}
            </button>
          )}
          {!revealed && (
            <button
              onClick={reveal}
              className="flex-1 py-3.5 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active"
            >
              👀 看答案
            </button>
          )}
        </div>
      )}
      {micError && <p className="mt-2 text-sm text-center text-orange-500">{micError}</p>}

      {/* Score */}
      {heard && (
        <div className="mt-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3">
          <div className="flex items-center justify-between">
            <span className={`font-bold ${scoreLabel(heard.score, lang).color}`}>{scoreLabel(heard.score, lang).text}</span>
            <span className="text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-50">{heard.score}</span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">聽到：{heard.best}</p>
          {lang === "ja" && heard.score < 90 && (
            <p className="text-[11px] text-gray-400 mt-1">日文辨識可能用不同漢字／假名表示，分數僅供參考</p>
          )}
        </div>
      )}

      {/* Answer */}
      {revealed && (
        <div className="mt-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 flex flex-wrap sm:flex-nowrap items-start justify-end gap-x-1 sm:gap-2">
          <div className="w-full sm:w-auto sm:flex-1">
            {mode === "order" && (
              <p className={`text-sm font-bold mb-1 ${orderCorrect ? "text-emerald-600" : "text-red-500"}`}>
                {orderCorrect ? "✓ 排對了！" : "✗ 正確順序："}
              </p>
            )}
            <p className="text-lg font-bold text-gray-900 dark:text-gray-50 leading-loose">{lang === "ja" ? <Furigana text={s.text} /> : s.text}</p>
            {mode === "listen" && <p className="text-sm text-gray-500 dark:text-gray-400">{s.zh}</p>}
          </div>
          <button onClick={() => play()} className="p-2 rounded-full text-blue-500 tap-active" aria-label="播放">
            <SpeakerIcon />
          </button>
          {lang === "de" && <GenderButton text={s.text} />}
          <TransButton text={s.text} lang={lang} />
          <CopyButton text={s.text} className="p-2" />
          {loadSettings().showStarButton && <SentenceStar text={s.text} lang={lang} />}
          <button onClick={() => play(0.6)} className="p-2 rounded-full text-gray-400 tap-active text-sm" aria-label="慢速">
            🐢
          </button>
        </div>
      )}

      {/* Grade */}
      {revealed && (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            onClick={() => onGrade(false)}
            className="py-3.5 rounded-xl font-bold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 tap-active"
          >
            😣 還不熟
          </button>
          <button
            onClick={() => onGrade(true)}
            className="py-3.5 rounded-xl font-bold bg-emerald-500 text-white tap-active"
          >
            😊 會了
          </button>
        </div>
      )}
    </div>
  );
}

// ── Session ─────────────────────────────────────────────────────────────────

function Session({ lang, level, topicId, group, mode }: { lang: Lang; level: string; topicId: string | null; group: TopicGroup | null; mode: DrillMode }) {
  const navigate = useNavigate();
  const [queue, setQueue] = useState(() => buildQueue(lang, level, topicId, group));
  const [idx, setIdx] = useState(0);
  const [again, setAgain] = useState<DrillSentence[]>([]);
  const [okCount, setOkCount] = useState(0);
  const [requeued] = useState(() => new Set<string>());
  const [baseSize] = useState(() => queue.length);
  const done = idx >= queue.length;
  const recorded = useRef(false);

  useEffect(() => {
    if (done && !recorded.current && baseSize > 0) {
      recorded.current = true;
      addDailyCount(baseSize);
      recordAction();
    }
  }, [done, baseSize]);

  const grade = (ok: boolean) => {
    const s = queue[idx];
    if (!requeued.has(s.id)) {
      gradeCard(s.id, ok);
      if (ok) setOkCount((c) => c + 1);
      else setAgain((a) => [...a, s]);
    }
    if (!ok && !requeued.has(s.id)) {
      requeued.add(s.id);
      setQueue((q) => [...q, s]);
    }
    setIdx((i) => i + 1);
  };

  const found = topicId ? findTopic(lang, topicId) : null;
  const foundLevel = found && getDrillLevels(lang).find((l) => l.level === found.level);
  const foundName = found?.level;
  useEffect(() => {
    if (topicId && foundName) markRead(`drill-${lang}-${foundName}`, topicId);
  }, [lang, topicId, foundName]);

  const topicTitle = topicId === `star-${lang}`
    ? "⭐ 我的星號句子"
    : topicId?.startsWith("note-star-")
    ? "⭐ 星號筆記"
    : topicId === "sp-star"
    ? "⭐ 星號短句"
    : topicId?.startsWith("dvx-") && topicId.endsWith("*")
    ? `${level} 單字例句`
    : topicId
    ? [found?.topic.title, foundLevel && topicNumber(foundLevel, topicId)].filter(Boolean).join(" ")
    : group
    ? TOPIC_GROUPS.find((g) => g.id === group)?.label
    : null;

  if (queue.length === 0) {
    return <p className="text-center py-16 text-gray-400">這裡還沒有句子</p>;
  }

  if (done) {
    return (
      <div className="pb-12 text-center">
        <div className="text-6xl mt-6">{again.length === 0 ? "🏆" : "💪"}</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mt-3">完成 {baseSize} 句！</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          會了 {okCount} 句・還不熟 {again.length} 句
        </p>
        {again.length > 0 && (
          <div className="mt-6 text-left">
            <h3 className="mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">再念幾遍這些句子</h3>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
              {again.map((s) => (
                <div key={s.id} className="flex flex-wrap sm:flex-nowrap items-center justify-end gap-x-1 sm:gap-2 px-4 py-3">
                  <div className="w-full sm:w-auto sm:flex-1">
                    <p className="text-base font-medium text-gray-900 dark:text-gray-50 leading-loose">{lang === "ja" ? <Furigana text={s.text} /> : s.text}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{s.zh}</p>
                  </div>
                  {lang === "de" && <GenderButton text={s.text} />}
                  <TransButton text={s.text} lang={lang} />
                  <CopyButton text={s.text} />
                  {loadSettings().showStarButton && <SentenceStar text={s.text} lang={lang} />}
                  <button onClick={() => speak(s.text, lang)} className="p-2 text-blue-500 tap-active" aria-label="播放">
                    <SpeakerIcon />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-8 grid grid-cols-2 gap-3">
          <button
            onClick={() => navigate("/drill")}
            className="py-3.5 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active"
          >
            回短句特訓
          </button>
          <button
            onClick={() => navigate(0)}
            className="py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active"
          >
            再來 10 句
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12">
      <div className="flex items-center gap-3 mb-5">
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 flex-shrink-0">
          {level}
        </span>
        <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${(idx / queue.length) * 100}%` }} />
        </div>
        <span className="text-sm text-gray-500 dark:text-gray-400 tabular-nums">{idx + 1} / {queue.length}</span>
      </div>
      {topicTitle && <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 -mt-2">{topicTitle}</p>}
      <DrillCard key={`${idx}-${queue[idx].id}`} s={queue[idx]} lang={lang} mode={mode} onGrade={grade} />
    </div>
  );
}

export default function DrillSessionPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const lang: Lang = params.get("lang") === "de" ? "de" : "ja";
  const level = params.get("level") ?? (lang === "de" ? "A1" : "N5");
  const topicId = params.get("topic");
  const g = params.get("group");
  const group = TOPIC_GROUPS.some((x) => x.id === g) ? (g as TopicGroup) : null;
  const m = params.get("mode");
  const mode: DrillMode = m === "listen" || m === "order" ? m : "speak";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.key]);

  return <Session key={location.key} lang={lang} level={level} topicId={topicId} group={group} mode={mode} />;
}
