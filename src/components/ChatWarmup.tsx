import { useState } from "react";
import SpeakButton from "./SpeakButton";
import Furigana from "./Furigana";
import SayCheck from "./SayCheck";
import { passScore } from "../lib/speakingCoach";
import { canRecognize } from "../lib/speech";

/**
 * Speak-style warm-up before the role-play: listen to and repeat the key phrases
 * (with a pronunciation score), then start the chat and try to use them.
 */
export default function ChatWarmup({ phrases, lang, onDone }: { phrases: { text: string; zh: string }[]; lang: "ja" | "de"; onDone: () => void }) {
  const [passed, setPassed] = useState<Set<number>>(new Set());
  const mic = canRecognize();
  return (
    <div className="mt-4">
      <div className="bg-gradient-to-br from-orange-50 to-pink-50 dark:from-orange-900/20 dark:to-pink-900/20 border border-orange-200 dark:border-orange-800 rounded-2xl p-4">
        <div className="font-bold text-gray-900 dark:text-gray-50">🔥 暖身：先練這 {phrases.length} 句，再開始聊</div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {mic ? "按 🔊 聽一次，再按 🎤 跟著說，會幫你打發音分數。" : "按 🔊 聽一次，跟著唸出來（這個瀏覽器不能用麥克風評分）。"}
          等一下聊天時，試著把這幾句用出來，AI 會製造機會給你說。
        </p>
        <div className="mt-3 space-y-2.5">
          {phrases.map((p, i) => (
            <div key={p.text} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2.5">
              <div className="flex items-start gap-2">
                <span className={`mt-1 w-5 h-5 shrink-0 rounded-full text-[11px] font-bold flex items-center justify-center ${passed.has(i) ? "bg-emerald-500 text-white" : "bg-gray-200 dark:bg-gray-700 text-gray-500"}`}>
                  {passed.has(i) ? "✓" : i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-lg text-gray-900 dark:text-gray-50 leading-loose">{lang === "ja" ? <Furigana text={p.text} /> : p.text}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{p.zh}</div>
                  <div className="mt-1.5 flex items-start gap-2 -ml-1.5">
                    <SpeakButton text={p.text} lang={lang} tools={false} />
                    <SayCheck target={p.text} lang={lang} onScore={(s) => s >= passScore(lang) && setPassed((cur) => new Set(cur).add(i))} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <button onClick={onDone} className="mt-4 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active">
        {mic && passed.size > 0 ? `✓ ${passed.size}/${phrases.length} 句過關，開始聊天 →` : "開始聊天 →"}
      </button>
      <button onClick={onDone} className="mt-2 w-full py-2 text-sm text-gray-500 dark:text-gray-400 tap-active">
        跳過暖身
      </button>
    </div>
  );
}
