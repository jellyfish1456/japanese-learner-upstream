import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import Furigana from "../components/Furigana";
import { DuoStar } from "../components/DuoParts";
import { DUO_WORDS, type DuoWord } from "../data/duo";
import { gradeDuo, loadAnchor, loadDuo, wordUnlocked, type DuoLang } from "../lib/duoSrs";
import { canRecognize, listenOnce, scoreSpeech, stopSpeaking, type ListenHandle } from "../lib/speech";
import { recordAction } from "../lib/streak";
import GermanHelp from "../components/GermanHelp";

/**
 * ⚡ 東京／柏林 切換衝刺 (Adversarial Sprint, inhibitory control — Green 1998):
 * the target language flips at random and the whole screen changes city, so the brain has to
 * suppress the other language and answer within a few seconds.
 */

interface Round {
  w: DuoWord;
  lang: DuoLang;
  via: "zh" | DuoLang;
}
interface Result {
  r: Round;
  ok: boolean;
  ms: number;
  timeout: boolean;
}

const ROUNDS = 12;

function makeRounds(direct: boolean): Round[] {
  const words = [...DUO_WORDS].sort(() => Math.random() - 0.5).slice(0, ROUNDS);
  return words.map((w) => {
    const lang: DuoLang = Math.random() < 0.5 ? "ja" : "de";
    return { w, lang, via: direct ? (lang === "ja" ? "de" : "ja") : "zh" };
  });
}

const say = (w: DuoWord, l: DuoLang) => (l === "ja" ? w.ja : w.de);

export default function DuoSprintPage() {
  const navigate = useNavigate();
  const [secs, setSecs] = useState(5);
  const [direct, setDirect] = useState(false);
  const [useMic, setUseMic] = useState(false);
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal" | "graded">("ask");
  const [left, setLeft] = useState(1);
  const [results, setResults] = useState<Result[]>([]);
  const [heard, setHeard] = useState("");
  const startAt = useRef(0);
  const usedMs = useRef(0);
  const listen = useRef<ListenHandle | null>(null);

  const round = rounds?.[i];

  const record = (r: Round, ok: boolean, ms: number, timeout: boolean) => {
    setResults((cur) => [...cur, { r, ok, ms, timeout }]);
    setPhase("graded");
    // speed drill: counts into the SRS only for languages that are already unlocked
    if (wordUnlocked(r.w, r.lang, loadDuo(), loadAnchor())) gradeDuo(`word:${r.w.id}:${r.lang}`, ok, ok && !timeout); // no confidence question here → a miss is never a 錯覺點
    recordAction();
  };

  // countdown
  useEffect(() => {
    if (!round || phase !== "ask") return;
    startAt.current = performance.now();
    setLeft(1);
    setHeard("");
    const total = secs * 1000;
    const t = window.setInterval(() => {
      const p = 1 - (performance.now() - startAt.current) / total;
      if (p <= 0) {
        window.clearInterval(t);
        listen.current?.stop();
        usedMs.current = total;
        setLeft(0);
        record(round, false, total, true);
      } else setLeft(p);
    }, 50);
    // 🎤 mode: listen right away in the target language
    if (useMic && canRecognize()) {
      const h = listenOnce(round.lang);
      listen.current = h;
      h.result
        .then((alts) => {
          if (!alts.length) return;
          window.clearInterval(t);
          const ms = performance.now() - startAt.current;
          usedMs.current = ms;
          setHeard(alts[0]);
          const target = say(round.w, round.lang);
          // nouns are listed with their article ("das Wasser"); saying just "Wasser" also counts
          const targets = [target, target.replace(/^(der|die|das)\s+/i, "")];
          const ok = targets.some((t) => scoreSpeech(alts, t, round.lang).score >= (round.lang === "ja" ? 70 : 75));
          record(round, ok, ms, false);
        })
        .catch(() => {});
    }
    return () => {
      window.clearInterval(t);
      listen.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, rounds, phase === "ask"]);

  useEffect(() => () => stopSpeaking(), []);

  const reveal = () => {
    listen.current?.stop();
    usedMs.current = performance.now() - startAt.current;
    setPhase("reveal");
  };

  const next = () => {
    setPhase("ask");
    setI((n) => n + 1);
  };

  // ── setup ──
  if (!rounds)
    return (
      <div className="pb-12">
        <button onClick={() => navigate("/")} className="mb-3 text-sm text-blue-600 dark:text-blue-400 tap-active">
          ‹ 雙語專區
        </button>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">⚡ 東京／柏林 切換衝刺</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          每題隨機切換城市：畫面變成 🗼 東京就說日文，變成 🐻 柏林就說德文。限時內說出來——訓練大腦「關掉另一個語言」的能力（抑制控制）。
        </p>
        <div className="mt-4 space-y-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 text-sm text-gray-700 dark:text-gray-200">
          <div className="flex items-center gap-2">
            每題秒數
            {[3, 5, 8].map((n) => (
              <button key={n} onClick={() => setSecs(n)} className={`px-3 py-1 rounded-full font-bold tap-active ${secs === n ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700"}`}>
                {n} 秒
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            題目
            <button onClick={() => setDirect(false)} className={`px-3 py-1 rounded-full font-bold tap-active ${!direct ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700"}`}>
              看中文
            </button>
            <button onClick={() => setDirect(true)} className={`px-3 py-1 rounded-full font-bold tap-active ${direct ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700"}`}>
              🪜 直連（日⇄德，不給中文）
            </button>
          </div>
          {canRecognize() && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={useMic} onChange={(e) => setUseMic(e.target.checked)} />
              🎤 用說的自動判定（不勾就自己翻牌對答案）
            </label>
          )}
        </div>
        <button
          onClick={() => {
            setRounds(makeRounds(direct));
            setI(0);
            setResults([]);
            setPhase("ask");
          }}
          className="mt-4 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-red-500 via-amber-500 to-slate-600 text-white tap-active"
        >
          開始 {ROUNDS} 題
        </button>
      </div>
    );

  // ── results ──
  if (!round) {
    const ok = results.filter((r) => r.ok);
    const avg = ok.length ? ok.reduce((a, r) => a + r.ms, 0) / ok.length / 1000 : 0;
    const misses = results.filter((r) => !r.ok);
    return (
      <div className="pb-12">
        <div className="text-center mt-6">
          <div className="text-5xl">{ok.length >= ROUNDS - 2 ? "🏆" : ok.length >= ROUNDS / 2 ? "⚡" : "💪"}</div>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-50">
            {ok.length} / {ROUNDS}
          </h2>
          {ok.length > 0 && <p className="text-sm text-gray-500 dark:text-gray-400">答對的平均反應時間 {avg.toFixed(1)} 秒</p>}
        </div>
        {misses.length > 0 && (
          <div className="mt-5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="font-bold text-gray-900 dark:text-gray-50">再記一次</div>
            <ul className="mt-2 space-y-1.5">
              {misses.map((m, k) => (
                <li key={k} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                  <span>{m.r.lang === "ja" ? "🗼" : "🐻"}</span>
                  <span className="text-gray-400">{m.r.w.zh}</span>→<b>{say(m.r.w, m.r.lang)}</b>
                  <SpeakButton text={say(m.r.w, m.r.lang)} lang={m.r.lang} noStar noTrans keepShown />
                  {m.timeout && <span className="text-xs text-orange-500">⏰</span>}
                  <DuoStar k={`word:${m.r.w.id}`} className="ml-auto" />
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => {
              setRounds(makeRounds(direct));
              setI(0);
              setResults([]);
              setPhase("ask");
            }}
            className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-red-500 via-amber-500 to-slate-600 text-white tap-active"
          >
            再衝一次
          </button>
          <button onClick={() => navigate("/")} className="flex-1 py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 tap-active">
            回雙語專區
          </button>
        </div>
      </div>
    );
  }

  // ── one round: the whole panel switches city ──
  const ja = round.lang === "ja";
  const last = results[results.length - 1];
  const answer = say(round.w, round.lang);
  return (
    <div className="pb-12">
      <div className="flex items-center mb-3 text-sm">
        <button onClick={() => setRounds(null)} className="text-blue-600 dark:text-blue-400 tap-active">
          ‹ 停止
        </button>
        <span className="ml-auto text-gray-500 dark:text-gray-400 tabular-nums">
          {i + 1}/{ROUNDS}・答對 {results.filter((r) => r.ok).length}
        </span>
        <DuoStar k={`word:${round.w.id}`} />
      </div>
      <div
        className={`rounded-3xl p-6 min-h-[22rem] flex flex-col transition-colors duration-200 ${
          ja ? "bg-gradient-to-br from-amber-50 to-red-100 dark:from-stone-800 dark:to-red-950 font-serif" : "bg-gradient-to-br from-slate-200 to-zinc-300 dark:from-slate-800 dark:to-zinc-900 font-sans"
        }`}
      >
        <div className={`text-center text-lg font-bold font-sans ${ja ? "text-red-700 dark:text-red-300" : "text-slate-800 dark:text-slate-100"}`}>{ja ? "🗼 東京・日本語で！" : "🐻 Berlin・Auf Deutsch!"}</div>
        <div className="mt-3 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div className={`h-full ${left > 0.3 ? (ja ? "bg-red-500" : "bg-slate-700 dark:bg-slate-300") : "bg-orange-500"}`} style={{ width: `${(phase === "ask" ? left : 0) * 100}%` }} />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          {round.via === "zh" ? (
            <div className="text-4xl font-bold text-gray-900 dark:text-gray-50 font-sans">{round.w.zh}</div>
          ) : (
            <>
              <div className="text-xs text-gray-500 font-sans">{round.via === "ja" ? "日文" : "德文"}：</div>
              <div className={`text-4xl font-bold text-gray-900 dark:text-gray-50 ${round.via === "ja" ? "font-serif" : "font-sans"}`}>{round.via === "ja" ? <Furigana text={round.w.ja} /> : round.w.de}</div>
            </>
          )}
          {phase !== "ask" && (
            <div className="mt-5">
              <div className="text-4xl font-bold text-gray-900 dark:text-gray-50 flex items-center gap-1 justify-center">
                {ja ? <Furigana text={answer} /> : answer}
                <SpeakButton text={answer} lang={round.lang} noStar noTrans keepShown />
              </div>
              {round.via !== "zh" && <div className="text-sm text-gray-500 font-sans">{round.w.zh}</div>}
              {(round.lang === "de" || round.via === "de") && (
                <div className="mt-2 text-left">
                  <GermanHelp text={round.w.de} />
                </div>
              )}
              {heard && <div className="mt-1 text-xs text-gray-500 font-sans">聽到：{heard}</div>}
              {phase === "graded" && last && (
                <div className={`mt-2 font-bold font-sans ${last.ok ? "text-emerald-600" : "text-orange-600"}`}>
                  {last.ok ? `✓ ${(last.ms / 1000).toFixed(1)} 秒` : last.timeout ? "⏰ 超時" : "✗ 再記一次"}
                </div>
              )}
            </div>
          )}
          {phase === "ask" && useMic && canRecognize() && <div className="mt-4 text-sm text-red-500 font-sans animate-pulse">🎤 請說⋯</div>}
        </div>
        <div className="font-sans">
          {phase === "ask" && (
            <button onClick={reveal} className="w-full py-3 rounded-xl font-bold bg-white/80 dark:bg-black/30 text-gray-800 dark:text-gray-100 tap-active">
              說完了，翻牌
            </button>
          )}
          {phase === "reveal" && (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => record(round, true, usedMs.current, false)} className="py-3 rounded-xl font-bold bg-emerald-500 text-white tap-active">
                ✓ 說對了
              </button>
              <button onClick={() => record(round, false, usedMs.current, false)} className="py-3 rounded-xl font-bold bg-white/80 dark:bg-black/30 text-red-600 tap-active">
                ✗ 沒說對
              </button>
            </div>
          )}
          {phase === "graded" && (
            <button onClick={next} className="w-full py-3 rounded-xl font-bold bg-gray-900 dark:bg-gray-50 text-white dark:text-gray-900 tap-active">
              {i + 1 < ROUNDS ? "下一題 →" : "看結果"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
