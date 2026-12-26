import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import HideCover from "../components/HideCover";
import SpeakButton from "../components/SpeakButton";
import { ARTICLE_STYLE, getGermanVocab, KIND_LABEL, nounLabel, type GermanWord } from "../data/germanVocab";
import { DE_VOCAB_KEY, gradeCard, isDue, loadDrill, MASTERED_BOX, today } from "../lib/drillProgress";
import { recordAction } from "../lib/streak";

const SESSION_SIZE = 15;
const DIR_KEY = "jp-learner:de-vocab-dir";
type Dir = "de2zh" | "zh2de";

function buildQueue(words: GermanWord[]): GermanWord[] {
  const cards = loadDrill(DE_VOCAB_KEY);
  const day = today();
  const q = words.filter((w) => isDue(cards[w.id], day)).slice(0, SESSION_SIZE);
  for (const w of words) {
    if (q.length >= SESSION_SIZE) break;
    if (!cards[w.id]) q.push(w);
  }
  if (q.length < SESSION_SIZE) {
    const rest = words.filter((w) => !q.includes(w)).sort((a, b) => (cards[a.id]?.box ?? 0) - (cards[b.id]?.box ?? 0));
    q.push(...rest.slice(0, SESSION_SIZE - q.length));
  }
  return q;
}

function WordTitle({ w, className = "" }: { w: GermanWord; className?: string }) {
  if (w.kind === "noun" && w.article) {
    return (
      <span className={className}>
        <span className={ARTICLE_STYLE[w.article].text}>{w.article}</span> {w.word}
      </span>
    );
  }
  return <span className={className}>{nounLabel(w)}</span>;
}

function WordDetails({ w, keepShown = false }: { w: GermanWord; keepShown?: boolean }) {
  const forms = (
    <div className="text-sm text-gray-500 dark:text-gray-400">
      {w.plural && <>複數：die {w.plural}</>}
      {w.forms && <>{w.kind === "verb" ? "變化：" : "比較級："}{w.forms}</>}
    </div>
  );
  return (
    <div className="space-y-3">
      {(w.plural || w.forms) && (keepShown ? forms : <HideCover lang="de">{forms}</HideCover>)}
      <div className="bg-gray-50 dark:bg-gray-900/40 rounded-xl p-3 flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-base text-gray-900 dark:text-gray-50">{w.ex}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{w.exZh}</div>
        </div>
        <SpeakButton text={w.ex} lang="de" keepShown={keepShown} />
      </div>
    </div>
  );
}

// ── Flashcard session ───────────────────────────────────────────────────────

function Session({ words, onExit }: { words: GermanWord[]; onExit: () => void }) {
  const [dir, setDir] = useState<Dir>(() => (localStorage.getItem(DIR_KEY) === "zh2de" ? "zh2de" : "de2zh"));
  const [queue, setQueue] = useState(() => buildQueue(words));
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<GermanWord[]>([]);
  const requeued = useRef(new Set<string>());
  const recorded = useRef(false);
  const done = idx >= queue.length;

  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true;
      recordAction();
    }
  }, [done]);

  const changeDir = (d: Dir) => {
    setDir(d);
    localStorage.setItem(DIR_KEY, d);
  };

  const grade = (ok: boolean) => {
    const w = queue[idx];
    gradeCard(w.id, ok, DE_VOCAB_KEY);
    if (!ok) {
      if (!missed.includes(w)) setMissed((m) => [...m, w]);
      if (!requeued.current.has(w.id)) {
        requeued.current.add(w.id);
        setQueue((q) => [...q, w]);
      }
    }
    setFlipped(false);
    setIdx((i) => i + 1);
  };

  if (done) {
    return (
      <div className="text-center pt-6">
        <div className="text-6xl">🎉</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">完成 {new Set(queue.map((x) => x.id)).size} 個單字</h2>
        {missed.length > 0 && (
          <div className="mt-6 text-left bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            <div className="px-4 py-2 text-sm font-semibold text-gray-500 dark:text-gray-400">還不熟的單字</div>
            {missed.map((w) => (
              <div key={w.id} className="px-4 py-2.5 flex items-center gap-2">
                <WordTitle w={w} className="font-semibold text-gray-900 dark:text-gray-50" />
                <span className="text-sm text-gray-500 dark:text-gray-400 truncate">{w.zh}</span>
                <SpeakButton text={nounLabel(w)} lang="de" className="ml-auto" />
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onExit} className="py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">
            回單字表
          </button>
          <button
            onClick={() => {
              setQueue(buildQueue(words));
              setIdx(0);
              setMissed([]);
              requeued.current = new Set();
              recorded.current = false;
            }}
            className="py-3 rounded-xl font-bold bg-blue-500 hover:bg-blue-600 text-white tap-active"
          >
            再來 {SESSION_SIZE} 個
          </button>
        </div>
      </div>
    );
  }

  const w = queue[idx];
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={onExit} className="text-sm text-gray-500 dark:text-gray-400">✕ 結束</button>
        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{idx + 1} / {queue.length}</span>
        <div className="flex rounded-lg bg-gray-100 dark:bg-gray-700 p-0.5 text-xs">
          {(["de2zh", "zh2de"] as const).map((d) => (
            <button
              key={d}
              onClick={() => changeDir(d)}
              className={`px-2 py-1 rounded-md ${dir === d ? "bg-white dark:bg-gray-900 shadow-sm font-bold text-gray-900 dark:text-gray-50" : "text-gray-500 dark:text-gray-400"}`}
            >
              {d === "de2zh" ? "德→中" : "中→德"}
            </button>
          ))}
        </div>
      </div>
      <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-4">
        <div className="h-full bg-blue-500 transition-all" style={{ width: `${(idx / queue.length) * 100}%` }} />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 min-h-[260px] flex flex-col">
        <div className="text-xs font-semibold text-gray-400 dark:text-gray-500">{KIND_LABEL[w.kind]}</div>
        <div className="flex-1 flex flex-col items-center justify-center text-center py-4">
          {dir === "de2zh" || flipped ? (
            <div className="flex items-center gap-2">
              <WordTitle w={w} className="text-3xl font-bold text-gray-900 dark:text-gray-50" />
              <SpeakButton text={nounLabel(w)} lang="de" keepShown />
            </div>
          ) : null}
          {dir === "zh2de" || flipped ? (
            <div className={`${dir === "zh2de" && !flipped ? "text-3xl font-bold text-gray-900 dark:text-gray-50" : "mt-2 text-lg text-gray-600 dark:text-gray-300"}`}>{w.zh}</div>
          ) : null}
          {dir === "zh2de" && !flipped && (
            <div className="mt-3 text-sm text-gray-400 dark:text-gray-500">先開口說出德文{w.kind === "noun" ? "（連冠詞）" : ""}，再翻面</div>
          )}
        </div>
        {flipped && <WordDetails w={w} keepShown />}
      </div>

      {!flipped ? (
        <button onClick={() => setFlipped(true)} className="mt-4 w-full py-3.5 rounded-xl font-bold bg-blue-500 hover:bg-blue-600 text-white tap-active">
          翻面
        </button>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button onClick={() => grade(false)} className="py-3.5 rounded-xl font-bold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 tap-active">
            😣 還不熟
          </button>
          <button onClick={() => grade(true)} className="py-3.5 rounded-xl font-bold bg-emerald-500 hover:bg-emerald-600 text-white tap-active">
            😊 記得
          </button>
        </div>
      )}
    </div>
  );
}

// ── Word list ───────────────────────────────────────────────────────────────

function WordList({ words }: { words: GermanWord[] }) {
  const [kind, setKind] = useState<GermanWord["kind"] | "all">("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const cards = useMemo(() => loadDrill(DE_VOCAB_KEY), []);

  const shown = words.filter((w) => {
    if (kind !== "all" && w.kind !== kind) return false;
    const s = q.trim().toLowerCase();
    return !s || w.word.toLowerCase().includes(s) || w.zh.includes(s);
  });

  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="搜尋德文或中文"
        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-base text-gray-900 dark:text-gray-50"
      />
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {(["all", "noun", "verb", "adj", "adv"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${kind === k ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"}`}
          >
            {k === "all" ? "全部" : KIND_LABEL[k]}
          </button>
        ))}
      </div>
      <div className="mt-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
        {shown.map((w) => {
          const box = cards[w.id]?.box;
          return (
            <div key={w.id}>
              <div className="flex items-center gap-2 px-4 py-3">
                <button onClick={() => setOpen(open === w.id ? null : w.id)} className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-1.5">
                    <WordTitle w={w} className="font-semibold text-gray-900 dark:text-gray-50" />
                    {box !== undefined && box >= MASTERED_BOX && <span className="text-xs">⭐</span>}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 truncate">{w.zh}</div>
                </button>
                <SpeakButton text={nounLabel(w)} lang="de" />
              </div>
              {open === w.id && (
                <div className="px-4 pb-3">
                  <WordDetails w={w} />
                </div>
              )}
            </div>
          );
        })}
        {shown.length === 0 && <div className="px-4 py-8 text-center text-gray-400">找不到符合的單字</div>}
      </div>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

export default function GermanVocabPage() {
  const { level = "a1" } = useParams<{ level: string }>();
  const navigate = useNavigate();
  const words = getGermanVocab(level);
  const [studying, setStudying] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [level, studying]);

  const stats = (() => {
    const cards = loadDrill(DE_VOCAB_KEY);
    const day = today();
    let learned = 0;
    let due = 0;
    let mastered = 0;
    for (const w of words) {
      const c = cards[w.id];
      if (!c) continue;
      learned++;
      if (isDue(c, day)) due++;
      if (c.box >= MASTERED_BOX) mastered++;
    }
    return { learned, due, mastered };
  })();

  if (words.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p>找不到這個級數</p>
        <button onClick={() => navigate("/")} className="mt-4 text-blue-500">回首頁</button>
      </div>
    );
  }

  if (studying) {
    return (
      <div className="pb-12">
        <Session
          key={level}
          words={words}
          onExit={() => setStudying(false)}
        />
      </div>
    );
  }

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🃏 德文單字 {level.toUpperCase()}</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">名詞冠詞顏色：<span className={ARTICLE_STYLE.der.text}>der 藍</span>・<span className={ARTICLE_STYLE.die.text}>die 紅</span>・<span className={ARTICLE_STYLE.das.text}>das 綠</span></p>

      <div className="mt-4 grid grid-cols-4 gap-2 text-center">
        {[
          ["總數", words.length],
          ["已學", stats.learned],
          ["待複習", stats.due],
          ["已掌握", stats.mastered],
        ].map(([label, n]) => (
          <div key={label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 py-2">
            <div className="text-lg font-bold tabular-nums text-gray-900 dark:text-gray-50">{n}</div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{label}</div>
          </div>
        ))}
      </div>

      <button onClick={() => setStudying(true)} className="mt-4 w-full py-3.5 rounded-xl font-bold bg-blue-500 hover:bg-blue-600 text-white tap-active shadow-sm">
        開始背 {SESSION_SIZE} 個單字
      </button>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          onClick={() => navigate(`/drill/session?lang=de&level=${level.toUpperCase()}&topic=dvx-${level.toLowerCase()}-*&mode=speak`)}
          className="py-3 rounded-xl text-sm font-bold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 tap-active"
        >
          🗣️ 例句短句特訓
        </button>
        <button
          onClick={() => navigate(`/de/gender?level=${level.toUpperCase()}`)}
          className="py-3 rounded-xl text-sm font-bold bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 tap-active"
        >
          🎨 der/die/das 練習
        </button>
      </div>

      <h3 className="mt-8 mb-3 text-lg font-bold text-gray-900 dark:text-gray-50">單字表</h3>
      <WordList words={words} />
    </div>
  );
}
