import type { SpeechLang } from "../lib/speech";
import { loadSettings } from "../lib/storage";
import { transParts, transPlain, useTrans } from "../lib/trans";
import CopyButton from "./CopyButton";
import SentencePopup from "./SentencePopup";
import SpeakButton from "./SpeakButton";

/** D on a Japanese sentence → its German; J on a German sentence → its Japanese (with readings) */
export default function TransButton({ text, lang }: { text: string; lang: SpeechLang }) {
  const enabled = loadSettings().showTransButton;
  const trans = useTrans(lang, text, enabled);
  if (!trans) return null;
  const toGerman = lang === "ja";
  return (
    <SentencePopup
      label={toGerman ? "看德文" : "看日文"}
      title={toGerman ? "看這句的德文" : "看這句的日文"}
      closedCls={toGerman ? "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30" : "text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30"}
      openCls={toGerman ? "text-white bg-emerald-600" : "text-white bg-rose-500"}
      icon={<span className="flex w-6 h-6 items-center justify-center rounded-full border-2 border-current text-sm font-bold leading-none">{toGerman ? "D" : "J"}</span>}
    >
      <div className="flex items-start gap-1">
        <div lang={toGerman ? "de" : "ja"} className={`flex-1 min-w-0 text-lg whitespace-pre-line break-words ${toGerman ? "" : "font-serif leading-loose"}`}>
          {toGerman
            ? trans
            : transParts(trans).map((p, i) =>
                p.reading ? (
                  <ruby key={i}>
                    {p.text}
                    <rt>{p.reading}</rt>
                  </ruby>
                ) : (
                  p.text
                ),
              )}
        </div>
        <SpeakButton text={transPlain(trans)} lang={toGerman ? "de" : "ja"} tools={false} />
        <CopyButton text={transPlain(trans)} />
      </div>
    </SentencePopup>
  );
}
