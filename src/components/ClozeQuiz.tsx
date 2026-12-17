import { useEffect, useRef, useState } from "react";
import SpeakButton from "./SpeakButton";
import { recordAction } from "../lib/streak";
import { speak } from "../lib/speech";

export interface ClozeItem {
  s: string; // sentence with ___
  a: string;
  opts: string[];
  why: string;
}


function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ClozeQuiz({ items: all, size = 10, onExit }: { items: ClozeItem[]; size?: number; onExit: () => void }) {
  const [items, setItems] = useState(() => shuffle(all).slice(0, size));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const recorded = useRef(false);
  const done = idx >= items.length;

  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true;
      recordAction();
    }
  }, [done]);

  if (done) {
    return (
      <div className="text-center pt-8">
        <div className="text-6xl">{score === items.length ? "🏆" : "💪"}</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">{score} / {items.length} 答對</h2>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onExit} className="py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">返回</button>
          <button
            onClick={() => {
              setItems(shuffle(all).slice(0, size));
              setIdx(0);
              setScore(0);
              recorded.current = false;
            }}
            className="py-3 rounded-xl font-bold bg-blue-500 text-white tap-active"
          >
            再來一回
          </button>
        </div>
      </div>
    );
  }

  const it = items[idx];
  const full = it.s.replace("___", it.a);
  const [before, after] = it.s.split("___");
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={onExit} className="text-sm text-gray-500 dark:text-gray-400">✕ 結束</button>
        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{idx + 1} / {items.length}</span>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 text-center">
        <div className="text-2xl font-bold text-gray-900 dark:text-gray-50 leading-relaxed">
          {before}
          <span className={`inline-block min-w-[3.5rem] border-b-2 ${picked ? "border-emerald-500 text-emerald-600 dark:text-emerald-400" : "border-gray-300 dark:border-gray-600"}`}>
            {picked ? it.a : " "}
          </span>
          {after}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {it.opts.map((o) => {
          const style = !picked
            ? "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
            : o === it.a
            ? "bg-emerald-500 text-white"
            : o === picked
            ? "bg-orange-400 text-white line-through"
            : "bg-gray-100 dark:bg-gray-700 text-gray-400";
          return (
            <button
              key={o}
              onClick={() => {
                if (picked) return;
                setPicked(o);
                if (o === it.a) setScore((s) => s + 1);
                speak(full, "de");
              }}
              className={`py-4 rounded-xl text-lg font-bold tap-active ${style}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-4 space-y-3">
          <div className="text-sm bg-sky-50 dark:bg-sky-900/20 text-sky-800 dark:text-sky-200 rounded-xl px-4 py-3 flex items-start gap-2">
            <span className="flex-1">💡 {it.why}</span>
            <SpeakButton text={full} lang="de" keepShown />
          </div>
          <button
            onClick={() => {
              setPicked(null);
              setIdx((i) => i + 1);
            }}
            className="w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active"
          >
            下一題
          </button>
        </div>
      )}
    </div>
  );
}

