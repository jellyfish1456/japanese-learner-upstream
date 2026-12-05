import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { findGermanSection } from "../data/germanSections";

export default function GermanComingSoonPage() {
  const { section = "", level } = useParams<{ section: string; level?: string }>();
  const navigate = useNavigate();
  const s = findGermanSection(section);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [section, level]);

  if (!s) {
    return (
      <div className="text-center py-16 text-gray-400 dark:text-gray-500">
        <div className="text-5xl mb-4">🇩🇪</div>
        <p>找不到這個區塊</p>
      </div>
    );
  }

  return (
    <div className="pb-12">
      <div className="text-center pt-6">
        <div className="text-6xl">{s.emoji}</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">
          {s.title}
          {level && <span className="ml-2 text-lg text-gray-500 dark:text-gray-400">{level.toUpperCase()}</span>}
        </h2>
        <p className="mt-1 text-gray-500 dark:text-gray-400">{s.desc}</p>
        <span className="inline-block mt-3 text-xs font-bold px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
          🚧 準備中
        </span>
      </div>

      <h3 className="mt-8 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">預計內容</h3>
      <ul className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
        {s.planned.map((p) => (
          <li key={p} className="flex items-start gap-3 px-4 py-3 text-base text-gray-800 dark:text-gray-200">
            <span className="text-gray-300 dark:text-gray-600 mt-0.5">○</span>
            {p}
          </li>
        ))}
      </ul>

      <button
        onClick={() => navigate("/")}
        className="mt-8 w-full py-3.5 rounded-xl font-bold bg-blue-500 hover:bg-blue-600 text-white tap-active"
      >
        回德文首頁
      </button>
    </div>
  );
}
