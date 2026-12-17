import { useLanguage } from "../lib/language";
import { setHideGerman, useHasGermanEyes, useHideGerman } from "../lib/hideGerman";

/** header button: on every screen with German sentences (always there in 德文學習, so nothing jumps) */
export function HideGermanHeaderButton() {
  const on = useHideGerman();
  const lang = useLanguage();
  const eyes = useHasGermanEyes();
  if (lang !== "de" && !eyes) return null;
  return (
    <button
      onClick={() => setHideGerman(!on)}
      aria-pressed={on}
      aria-label={on ? "顯示所有德文" : "遮住所有德文"}
      title={on ? "顯示所有德文" : "遮住所有德文（每句可以自己按眼睛打開）"}
      className={`flex-shrink-0 whitespace-nowrap mr-1 px-2 py-1 rounded-full text-sm font-bold transition-colors tap-active ${
        on ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
      }`}
    >
      {on ? "🙈" : "👁️"} 德
    </button>
  );
}

/** the same switch with an explanation, on the German home */
export default function HideGermanCard() {
  const on = useHideGerman();
  return (
    <button
      onClick={() => setHideGerman(!on)}
      role="switch"
      aria-checked={on}
      className={`mt-2 w-full rounded-2xl border px-4 py-3 flex items-center gap-3 text-left tap-active ${
        on ? "bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
      }`}
    >
      <span className="text-2xl">{on ? "🙈" : "👁️"}</span>
      <span className="flex-1">
        <span className="block font-bold text-gray-900 dark:text-gray-50">{on ? "所有德文已遮住" : "一鍵遮住所有德文"}</span>
        <span className="block text-xs text-gray-500 dark:text-gray-400">想看哪一句，就按那一句的眼睛。右上角的「德」隨時可以切換</span>
      </span>
      <span className={`w-11 h-6 rounded-full p-0.5 transition-colors ${on ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-600"}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
