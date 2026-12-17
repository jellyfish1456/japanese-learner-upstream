import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Furigana from "../components/Furigana";
import SpeakButton from "../components/SpeakButton";
import { starredSentences } from "../data/starPool";
import { useLanguage, type Lang } from "../lib/language";
import { SENT_STAR_EVENT, loadSentenceStars } from "../lib/sentenceStars";

/** ⭐ 我的星號句子: every sentence starred with the ☆ next to a 🔊, per language, + drill review. */
export default function StarredSentencesPage() {
  const navigate = useNavigate();
  const appLang = useLanguage();
  const [params, setParams] = useSearchParams();
  const lang: Lang = params.get("lang") === "de" ? "de" : params.get("lang") === "ja" ? "ja" : appLang;
  const [, setTick] = useState(0);
  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener(SENT_STAR_EVENT, f);
    return () => window.removeEventListener(SENT_STAR_EVENT, f);
  }, []);
  const list = starredSentences(lang);
  const counts = { ja: loadSentenceStars().filter((s) => s.lang === "ja").length, de: loadSentenceStars().filter((s) => s.lang === "de").length };

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">⭐ 我的星號句子</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">在任何句子旁按 ☆ 就會收進來。👁️ 先把句子藏起來，看中文自己想想看。</p>
      <div className="mt-3 flex gap-1.5">
        {(["ja", "de"] as const).map((l) => (
          <button
            key={l}
            onClick={() => setParams({ lang: l }, { replace: true })}
            className={`flex-1 py-1.5 rounded-lg text-sm font-bold tap-active ${lang === l ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"}`}
          >
            {l === "ja" ? "🇯🇵 日文" : "🇩🇪 德文"}（{counts[l]}）
          </button>
        ))}
      </div>
      {list.length > 0 && (
        <button
          onClick={() => navigate(`/drill/session?${new URLSearchParams({ lang, level: "⭐", topic: `star-${lang}`, mode: "speak" })}`)}
          className="mt-3 w-full py-2.5 rounded-xl font-bold bg-amber-400 text-gray-900 tap-active"
        >
          🧠 複習星號句子（{list.length} 句）
        </button>
      )}
      <div className="mt-3 space-y-2">
        {list.length === 0 && <div className="text-center text-gray-400 py-10">還沒有星號句子。到任何練習頁，在 🔊 旁邊按 ☆ 就可以收藏。</div>}
        {list.map((s) => (
          <div key={s.id} className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-2">
            <div className="text-xs text-gray-500 dark:text-gray-400">{s.zh}</div>
            <div className="fl-row flex flex-wrap items-center gap-x-1">
              <div className={`flex-1 min-w-[60%] text-lg font-semibold text-gray-900 dark:text-gray-50 ${lang === "ja" ? "font-serif" : ""}`}>
                {lang === "ja" ? <Furigana text={s.text} /> : s.text}
              </div>
              <span className="ml-auto">
                <SpeakButton text={s.text} lang={lang} />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
