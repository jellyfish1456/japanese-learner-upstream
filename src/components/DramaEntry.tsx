import { useNavigate } from "react-router-dom";
import { DRAMA_CLIPS } from "../data/drama";

/** Entry card for 🎥 Learn from Drama on the Japanese home. */
export default function DramaEntry() {
  const navigate = useNavigate();
  const dramas = [...new Set(DRAMA_CLIPS.map((c) => c.dramaZh.replace(/ (東京故事|初戀|GTO)$/, "")))];
  return (
    <button
      onClick={() => navigate("/drama")}
      className="w-full mb-4 bg-gradient-to-r from-rose-600 to-amber-600 text-white rounded-2xl p-4 flex items-center gap-3 tap-active shadow-sm"
    >
      <span className="text-3xl">🎥</span>
      <span className="text-left flex-1 min-w-0">
        <span className="block font-bold">Learn from Drama</span>
        <span className="block text-xs opacity-90">
          看日劇片段學日文・{DRAMA_CLIPS.length} 段：{dramas.join("、")}
        </span>
      </span>
      <span className="opacity-70">›</span>
    </button>
  );
}
