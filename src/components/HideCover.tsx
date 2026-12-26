import { useState, type ReactNode } from "react";
import { useHideEpoch, useHideLang } from "../lib/hideLang";
import { LANG_META, type Lang } from "../lib/language";

/** text without its own 🔊/👁️ row (verb forms, news sentences): covered by 一鍵遮住, tap to see it */
export default function HideCover({ lang, inline = false, children }: { lang: Lang; inline?: boolean; children: ReactNode }) {
  const hide = useHideLang(lang);
  const epoch = useHideEpoch(lang);
  const [opened, setOpened] = useState(-1);
  if (!hide || opened === epoch) return children;
  const label = `按一下看${LANG_META[lang].label}`;
  return (
    <button
      onClick={(e) => {
        // the row around it may play or copy the sentence
        e.stopPropagation();
        setOpened(epoch);
      }}
      aria-label={label}
      className={`rounded-xl text-sm leading-normal bg-slate-400/20 text-gray-500 dark:text-gray-400 tap-active ${inline ? "px-4 py-1.5 mx-0.5" : "w-full py-3"}`}
    >
      👁️{inline ? "" : ` ${label}`}
    </button>
  );
}
