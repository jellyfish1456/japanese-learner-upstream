import { useState } from "react";
import { LANG_META, setLanguage, useLanguage, type Lang } from "../lib/language";
import JapaneseHomePage from "./JapaneseHomePage";
import GermanHomePage from "./GermanHomePage";
import DrillHero from "../components/DrillHero";
import DuoHomePage from "./DuoHomePage";

const DUO_KEY = "jp-learner:home-duo";

function LanguageSwitcher({ lang, duo, setDuo }: { lang: Lang; duo: boolean; setDuo: (v: boolean) => void }) {
  const tab = (active: boolean) =>
    `py-2.5 rounded-xl whitespace-nowrap text-[length:min(var(--text-sm),4.1vw)] sm:text-base font-bold transition-all tap-active ${
      active ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"
    }`;
  return (
    <div className="grid grid-cols-3 gap-1 p-1 mb-6 bg-gray-200/70 dark:bg-gray-800 rounded-2xl" role="tablist">
      {(Object.keys(LANG_META) as Lang[]).map((l) => (
        <button
          key={l}
          role="tab"
          aria-selected={!duo && lang === l}
          onClick={() => {
            setLanguage(l);
            setDuo(false);
          }}
          className={`py-2.5 rounded-xl whitespace-nowrap text-[length:min(var(--text-sm),4.1vw)] sm:text-base font-bold transition-all tap-active ${
            !duo && lang === l
              ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          {LANG_META[l].flag} {LANG_META[l].label}學習
        </button>
      ))}
      <button role="tab" aria-selected={duo} onClick={() => setDuo(true)} className={tab(duo)}>
        🇯🇵🇩🇪 雙語同步
      </button>
    </div>
  );
}

export default function HomePage() {
  const lang = useLanguage();
  const [duo, setDuoState] = useState(() => localStorage.getItem(DUO_KEY) === "1");
  const setDuo = (v: boolean) => {
    setDuoState(v);
    try {
      localStorage.setItem(DUO_KEY, v ? "1" : "0");
    } catch { /* ignore */ }
  };
  return (
    <div>
      <LanguageSwitcher lang={lang} duo={duo} setDuo={setDuo} />
      {duo ? (
        <DuoHomePage />
      ) : (
        <>
          <DrillHero key={lang} lang={lang} />
          {lang === "de" ? <GermanHomePage /> : <JapaneseHomePage />}
        </>
      )}
    </div>
  );
}
