import { useNavigate } from "react-router-dom";
import { SCENES } from "../data/scenePhrases";

/** Entry card for 🎬 場景短句 (used on 日文 / 德文 / 雙語 homes). */
export default function ScenesEntry({ show }: { show?: "ja" | "de" | "both" }) {
  const navigate = useNavigate();
  const total = SCENES.reduce((n, s) => n + s.phrases.length, 0);
  return (
    <button
      onClick={() => navigate(show ? `/scenes?show=${show}` : "/scenes")}
      className="w-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white rounded-2xl p-4 flex items-center gap-3 tap-active shadow-sm"
    >
      <span className="text-3xl">🎬</span>
      <span className="text-left flex-1 min-w-0">
        <span className="block font-bold">場景短句 {total} 句</span>
        <span className="block text-xs opacity-85 truncate">
          {SCENES.slice(0, 8).map((s) => s.emoji + s.title.split("・")[0]).join("・")}⋯ 日德對照・🎤 跟著說
        </span>
      </span>
      <span className="opacity-70">›</span>
    </button>
  );
}
