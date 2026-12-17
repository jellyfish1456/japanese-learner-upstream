import { useState } from "react";
import { speak, speakLive, type SpeechLang } from "../lib/speech";
import CopyButton from "./CopyButton";
import GenderButton from "./GenderButton";
import TransButton from "./TransButton";
import FollowSayButton from "./FollowSayButton";
import { EyeButton, SentenceStar } from "./SentenceTools";
import { useHideGerman } from "../lib/hideGerman";
import { loadSettings } from "../lib/storage";

interface SpeakButtonProps {
  text: string;
  className?: string;
  rateOverride?: number;
  lang?: SpeechLang;
  /** text never has a recording (AI chat) → browser voice directly */
  live?: boolean;
  /** false = only the bare 🔊 (flashcards: the card itself must stay tappable to flip) */
  tools?: boolean;
  /** hide the ☆ where the page already has its own star system (duo items, notes, scenario phrases) */
  noStar?: boolean;
  /** answers the learner has just worked for: 一鍵遮住所有德文 leaves them open */
  keepShown?: boolean;
  /** the other language already stands beside it (日德並排) → no D / J */
  noTrans?: boolean;
  /** 👁️ also for a live text (AI chat messages) */
  liveEye?: boolean;
}

export default function SpeakButton({ text, className, rateOverride, lang = "ja", live = false, tools = true, noStar = false, keepShown = false, noTrans = false, liveEye = false }: SpeakButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const settings = loadSettings();
  const hideAll = useHideGerman() && lang === "de" && !keepShown;

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    const settings = loadSettings();
    const rate = rateOverride ?? settings.speechRate ?? 0.9;
    setSpeaking(true);
    (live ? speakLive : speak)(text, lang, rate, () => setSpeaking(false));
  };

  const button = (
    <button
      onClick={handleSpeak}
      className={`p-1.5 rounded-full transition-colors tap-active flex-shrink-0 ${
        speaking
          ? "text-blue-500 bg-blue-50 dark:bg-blue-900/30"
          : "text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
      } ${className ?? ""}`}
      aria-label="播放發音"
    >
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
      </svg>
    </button>
  );
  // flashcards / warm-up: exactly the original bare 🔊 (no wrapper — the card must stay tappable to flip)
  if (!tools) return button;
  return (
    <span className={`fl-keep inline-flex items-center flex-shrink-0 ${tools && !live ? "fl-tools" : ""}`}>
      {button}
      {tools && !live && settings.showFollowSay && <FollowSayButton text={text} lang={lang} />}
      {tools && (!live || liveEye) && (settings.showEyeButton || hideAll) && <EyeButton text={text} lang={lang} keepShown={keepShown} />}
      {lang === "de" && <GenderButton text={text} />}
      {!live && !noTrans && <TransButton text={text} lang={lang} />}
      <CopyButton text={text} />
      {tools && !noStar && !live && settings.showStarButton && <SentenceStar text={text} lang={lang} />}
    </span>
  );
}
