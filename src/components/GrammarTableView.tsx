import { useState } from "react";
import SpeakButton from "./SpeakButton";
import { useHideGerman, useHideGermanEpoch } from "../lib/hideGerman";
import type { GrammarTable } from "../data/germanTables";

const GENDER_COLOR = [
  "",
  "text-blue-600 dark:text-blue-400",
  "text-rose-600 dark:text-rose-400",
  "text-emerald-600 dark:text-emerald-400",
  "text-amber-600 dark:text-amber-400",
];

function Cell({ text }: { text: string }) {
  const i = text.indexOf("|");
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="underline decoration-2 underline-offset-2">{text.slice(i + 1)}</span>
    </>
  );
}

/** A grammar table with an optional "cover and recall" mode: cells are hidden until tapped. */
export default function GrammarTableView({ t, compact = false }: { t: GrammarTable; compact?: boolean }) {
  // 一鍵遮住所有德文 also covers the tables; the button here overrides it
  const hideAll = useHideGerman();
  const epoch = useHideGermanEpoch();
  const [own, setOwn] = useState<{ epoch: number; quiz: boolean } | null>(null);
  const quiz = own?.epoch === epoch ? own.quiz : hideAll;
  const [shown, setShown] = useState<Set<string>>(new Set());

  const toggleQuiz = () => {
    setOwn({ epoch, quiz: !quiz });
    setShown(new Set());
  };
  const reveal = (key: string) =>
    setShown((s) => {
      const n = new Set(s);
      n.add(key);
      return n;
    });
  const total = t.rows.reduce((n, r) => n + r.length - 1, 0);

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 ${compact ? "p-3" : "p-4"}`}>
      <div className="flex items-center gap-2 mb-2">
        <h4 className="font-bold text-gray-900 dark:text-gray-50 flex-1">
          {t.title} <span className="text-xs font-normal text-gray-400">{t.level}</span>
        </h4>
        <button
          onClick={toggleQuiz}
          className={`text-xs px-2.5 py-1 rounded-full whitespace-nowrap ${quiz ? "bg-orange-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"}`}
        >
          {quiz ? `背誦中 ${shown.size}/${total}` : "🙈 遮住背"}
        </button>
      </div>
      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              {t.headers.map((h, i) => (
                <th key={i} className={`pb-1.5 px-1 text-xs font-semibold text-left whitespace-nowrap ${t.gender && i > 0 ? GENDER_COLOR[i] : "text-gray-400"}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r, ri) => (
              <tr key={ri} className="border-t border-gray-100 dark:border-gray-700 align-top">
                {r.map((c, ci) => {
                  if (ci === 0)
                    return (
                      <td key={ci} className="py-2 px-1 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {c}
                      </td>
                    );
                  const key = `${ri}-${ci}`;
                  const hidden = quiz && !shown.has(key);
                  return (
                    <td
                      key={ci}
                      onClick={hidden ? () => reveal(key) : undefined}
                      className={`py-2 px-1 font-semibold ${t.gender ? "whitespace-nowrap " : ""}${t.gender ? GENDER_COLOR[ci] : "text-gray-900 dark:text-gray-50"} ${hidden ? "cursor-pointer" : ""}`}
                    >
                      {hidden ? <span className="inline-block min-w-[2.5rem] h-5 rounded bg-gray-200 dark:bg-gray-600 align-middle" /> : <Cell text={c} />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {quiz && <p className="mt-2 text-xs text-gray-400">先在心裡說出答案，再點灰色格子對答案。</p>}
      {t.note && <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 bg-amber-50 dark:bg-amber-900/20 rounded-xl px-3 py-2">💡 {t.note}</p>}
      {t.examples && (
        <div className="mt-2 space-y-1.5">
          {t.examples.map((e) => (
            <div key={e.de} className="flex items-start gap-2 bg-gray-50 dark:bg-gray-900/40 rounded-xl px-3 py-2">
              <div className="flex-1 min-w-0">
                <div className="text-base text-gray-900 dark:text-gray-50">{e.de}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{e.zh}</div>
              </div>
              <SpeakButton text={e.de} lang="de" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
