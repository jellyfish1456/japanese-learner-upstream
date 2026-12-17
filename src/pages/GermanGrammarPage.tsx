import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import GrammarTableView from "../components/GrammarTableView";
import SpeakButton from "../components/SpeakButton";
import { findTable, LESSON_TABLES } from "../data/germanTables";
import { getGermanLessons } from "../data/germanGrammar";
import { GERMAN_LEVELS } from "../data/germanSections";
import { useHideGerman } from "../lib/hideGerman";

export default function GermanGrammarPage() {
  const { level = "a1" } = useParams<{ level: string }>();
  const navigate = useNavigate();
  const lessons = getGermanLessons(level);
  const hideAll = useHideGerman();
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [level]);

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">📖 德文文法 {level.toUpperCase()}</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{lessons.length} 課，每課附變化表，例句都可以進短句特訓開口練</p>
      <button
        onClick={() => navigate("/de/tables")}
        className="mt-3 w-full py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-500 to-blue-500 text-white tap-active"
      >
        📊 所有文法表格總覽（der/die/das、四格、動詞、形容詞⋯⋯）
      </button>

      <div className="mt-4 grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {GERMAN_LEVELS.map((l) => (
          <button
            key={l.level}
            onClick={() => {
              setOpen(null);
              navigate(`/de/grammar-lessons/${l.level.toLowerCase()}`, { replace: true });
            }}
            className={`py-2 rounded-xl text-base font-bold tap-active ${
              l.level.toLowerCase() === level.toLowerCase() ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {lessons.map((l, i) => {
          const isOpen = open === l.id;
          return (
            <div key={l.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <button onClick={() => setOpen(isOpen ? null : l.id)} className="w-full px-4 py-3.5 flex items-center gap-3 text-left tap-active">
                <span className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-sm font-bold flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 dark:text-gray-50">{l.title}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 truncate">{hideAll && !isOpen ? "🙈" : l.point}</div>
                </div>
                <span className={`text-gray-400 transition-transform ${isOpen ? "rotate-90" : ""}`}>›</span>
              </button>
              {isOpen && (
                <div className="px-4 pb-4 space-y-3">
                  <p className="text-base leading-relaxed text-gray-700 dark:text-gray-300">{l.explanation}</p>
                  {(LESSON_TABLES[l.id] ?? []).map((tid) => {
                    const t = findTable(tid);
                    return t ? <GrammarTableView key={tid} t={t} compact /> : null;
                  })}
                  <div className="space-y-2">
                    {l.examples.map((e) => (
                      <div key={e.de} className="bg-gray-50 dark:bg-gray-900/40 rounded-xl p-3 flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-base text-gray-900 dark:text-gray-50">{e.de}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{e.zh}</div>
                        </div>
                        <SpeakButton text={e.de} lang="de" />
                      </div>
                    ))}
                  </div>
                  <div className="text-sm bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 rounded-xl px-4 py-3">💡 {l.tip}</div>
                  <button
                    onClick={() => navigate(`/drill/session?lang=de&level=${level.toUpperCase()}&topic=dgx-${l.id}&mode=speak`)}
                    className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active"
                  >
                    🗣️ 開口練這課的例句
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
