import CopyButton from "../components/CopyButton";
import GenderButton from "../components/GenderButton";
import TransButton from "../components/TransButton";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getDrillLevels } from "../data/drill";
import { getGermanDialogues } from "../data/germanDialogues";
import { GERMAN_LEVELS } from "../data/germanSections";
import { speak, stopSpeaking } from "../lib/speech";
import { recordAction } from "../lib/streak";

const ROUND = 10;
const RATES = [0.7, 0.9, 1.05];

interface Line {
  de: string;
  zh: string;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Dialogue lines + short-sentence bank of the level (no vocab examples — too easy to guess). */
function pool(level: string): Line[] {
  const L = level.toUpperCase();
  const seen = new Set<string>();
  const out: Line[] = [];
  const add = (de: string, zh: string) => {
    if (seen.has(de) || de.split(" ").length < 3) return;
    seen.add(de);
    out.push({ de, zh });
  };
  for (const d of getGermanDialogues(L)) for (const l of d.lines) add(l.de, l.zh);
  const lv = getDrillLevels("de").find((x) => x.level === L);
  for (const t of lv?.topics ?? []) if (t.id.startsWith("de-")) for (const s of t.sentences) add(s.text, s.zh);
  return out;
}

function makeRound(level: string) {
  const all = pool(level);
  return shuffle(all)
    .slice(0, ROUND)
    .map((q) => ({ ...q, options: shuffle([q.zh, ...shuffle(all.filter((x) => x.zh !== q.zh)).slice(0, 3).map((x) => x.zh)]) }));
}

export default function GermanListeningPage() {
  const { level = "a1" } = useParams<{ level: string }>();
  const navigate = useNavigate();
  const [round, setRound] = useState(() => makeRound(level));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [rate, setRate] = useState(0.9);
  const recorded = useRef(false);
  const done = idx >= round.length;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [level]);

  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true;
      recordAction();
    }
  }, [done]);

  useEffect(() => () => stopSpeaking(), []);

  const restart = (lv: string) => {
    setRound(makeRound(lv));
    setIdx(0);
    setScore(0);
    setPicked(null);
    recorded.current = false;
  };

  const levelTabs = (
    <div className="grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl mb-4">
      {GERMAN_LEVELS.map((l) => (
        <button
          key={l.level}
          onClick={() => {
            navigate(`/de/listening/${l.level.toLowerCase()}`, { replace: true });
            restart(l.level);
          }}
          className={`py-2 rounded-xl text-base font-bold tap-active ${
            l.level.toLowerCase() === level.toLowerCase() ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"
          }`}
        >
          {l.level}
        </button>
      ))}
    </div>
  );

  if (done) {
    return (
      <div className="pb-12">
        {levelTabs}
        <div className="text-center pt-6">
          <div className="text-6xl">{score === round.length ? "🏆" : score >= 7 ? "🎉" : "💪"}</div>
          <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">{score} / {round.length} 答對</h2>
          <button onClick={() => restart(level)} className="mt-6 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active">
            再來 {ROUND} 題
          </button>
        </div>
      </div>
    );
  }

  const q = round[idx];
  return (
    <div className="pb-12">
      {levelTabs}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-bold text-gray-700 dark:text-gray-200">🎧 聽德文選中文</span>
        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{idx + 1} / {round.length}</span>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 text-center">
        <button onClick={() => speak(q.de, "de", rate)} className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 text-white text-4xl shadow-md tap-active">
          🔊
        </button>
        <div className="mt-3 flex justify-center gap-2">
          {RATES.map((r) => (
            <button
              key={r}
              onClick={() => {
                setRate(r);
                speak(q.de, "de", r);
              }}
              className={`px-3 py-1 rounded-full text-xs ${rate === r ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300"}`}
            >
              {r === 0.7 ? "🐢 慢" : r === 0.9 ? "一般" : "🐇 快"}
            </button>
          ))}
        </div>
        {picked && (
          <div className="mt-4 flex items-center justify-center gap-1 text-lg font-semibold text-gray-900 dark:text-gray-50">
            {q.de}
            <GenderButton text={q.de} />
            <TransButton text={q.de} lang="de" />
            <CopyButton text={q.de} />
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {q.options.map((o) => {
          const style = !picked
            ? "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
            : o === q.zh
            ? "bg-emerald-500 text-white"
            : o === picked
            ? "bg-orange-400 text-white"
            : "bg-gray-100 dark:bg-gray-700 text-gray-400";
          return (
            <button
              key={o}
              onClick={() => {
                if (picked) return;
                setPicked(o);
                if (o === q.zh) setScore((s) => s + 1);
              }}
              className={`w-full px-4 py-3.5 rounded-xl text-left text-base tap-active ${style}`}
            >
              {o}
            </button>
          );
        })}
      </div>

      {picked ? (
        <button
          onClick={() => {
            setPicked(null);
            setIdx((i) => i + 1);
          }}
          className="mt-4 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active"
        >
          下一題
        </button>
      ) : (
        <p className="mt-4 text-center text-xs text-gray-400 dark:text-gray-500">先按 🔊 播放，可以重複聽</p>
      )}
    </div>
  );
}
