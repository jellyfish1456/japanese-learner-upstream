import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ClozeQuiz, { type ClozeItem } from "../components/ClozeQuiz";
import { GERMAN_LEVELS } from "../data/germanSections";

const modules = import.meta.glob<{ level: string; items: ClozeItem[] }>("../../data/german/quiz/*.json", { eager: true, import: "default" });
const BY_LEVEL: Record<string, ClozeItem[]> = {};
for (const f of Object.values(modules)) BY_LEVEL[f.level] = f.items;

export default function GermanGrammarQuizPage() {
  const { level = "a1" } = useParams<{ level: string }>();
  const navigate = useNavigate();
  const items = BY_LEVEL[level.toUpperCase()] ?? [];
  const [round, setRound] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [level]);

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-3">✏️ 克漏字測驗 {level.toUpperCase()}</h2>
      <div className="grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl mb-4">
        {GERMAN_LEVELS.map((l) => (
          <button
            key={l.level}
            onClick={() => navigate(`/de/grammar-quiz/${l.level.toLowerCase()}`, { replace: true })}
            className={`py-2 rounded-xl text-base font-bold tap-active ${
              l.level.toLowerCase() === level.toLowerCase() ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>
      <ClozeQuiz
        key={`${level}-${round}`}
        items={items}
        size={10}
        onExit={() => {
          navigate(`/de/grammar-lessons/${level}`);
        }}
      />
      <button onClick={() => setRound((r) => r + 1)} className="mt-6 w-full py-2.5 text-sm text-gray-500 dark:text-gray-400">
        🔀 換一組題目
      </button>
    </div>
  );
}
