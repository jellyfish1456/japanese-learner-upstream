import { useNavigate } from "react-router-dom";
import { loadSentenceStars } from "../lib/sentenceStars";

/** small entry to ⭐ 我的星號句子 (the ☆ next to every 🔊) */
export default function StarsEntry({ lang }: { lang?: "ja" | "de" }) {
  const navigate = useNavigate();
  const n = loadSentenceStars().filter((s) => !lang || s.lang === lang).length;
  return (
    <button
      onClick={() => navigate(lang ? `/stars?lang=${lang}` : "/stars")}
      className="mt-2 w-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl px-4 py-3 flex items-center gap-3 tap-active"
    >
      <span className="text-2xl">⭐</span>
      <span className="text-left flex-1">
        <span className="block font-bold text-gray-900 dark:text-gray-50">我的星號句子 {n}</span>
        <span className="block text-xs text-gray-500 dark:text-gray-400">任何句子旁按 ☆ 收藏，這裡統一複習</span>
      </span>
      <span className="text-gray-400">›</span>
    </button>
  );
}
