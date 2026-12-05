import { LANG_META, setLanguage, useLanguage, type Lang } from "../lib/language";
import JapaneseHomePage from "./JapaneseHomePage";
import GermanHomePage from "./GermanHomePage";
import DrillHero from "../components/DrillHero";

function LanguageSwitcher({ lang }: { lang: Lang }) {
  return (
    <div className="grid grid-cols-2 gap-1 p-1 mb-6 bg-gray-200/70 dark:bg-gray-800 rounded-2xl" role="tablist">
      {(Object.keys(LANG_META) as Lang[]).map((l) => (
        <button
          key={l}
          role="tab"
          aria-selected={lang === l}
          onClick={() => setLanguage(l)}
          className={`py-2.5 rounded-xl text-base font-bold transition-all tap-active ${
            lang === l
              ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          {LANG_META[l].flag} {LANG_META[l].label}學習
        </button>
      ))}
    </div>
  );
}

export default function HomePage() {
  const lang = useLanguage();
  return (
    <div>
      <LanguageSwitcher lang={lang} />
      <DrillHero key={lang} lang={lang} />
      {lang === "de" ? <GermanHomePage /> : <JapaneseHomePage />}
    </div>
  );
}
