import { useNavigate } from "react-router-dom";

/** Entry card for 🏋️ 健身聽力 (/gym): eyes-free, works with the phone locked. */
export default function GymEntry({ lang }: { lang: "ja" | "de" }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(`/gym?lang=${lang}`)}
      className="mt-4 w-full bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-2xl p-4 flex items-center gap-3 tap-active shadow-sm"
    >
      <span className="text-3xl">🏋️</span>
      <span className="text-left flex-1 min-w-0">
        <span className="block font-bold">健身聽力</span>
        <span className="block text-xs opacity-90">不用看螢幕・鎖屏也能播・中文{lang === "ja" ? "日文" : "德文"}輪流唸</span>
      </span>
      <span className="opacity-70">›</span>
    </button>
  );
}
