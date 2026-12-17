import { useMemo } from "react";
import { GENDER_META } from "../data/duoGerman";
import { nounsIn } from "../data/germanNouns";
import { loadSettings } from "../lib/storage";
import SentencePopup from "./SentencePopup";

/** ❗ next to every German sentence: der/die/das, plural and meaning of each noun in it */
export default function GenderButton({ text }: { text: string }) {
  const nouns = useMemo(() => nounsIn(text), [text]);
  if (!nouns.length || !loadSettings().showGenderButton) return null;
  return (
    <SentencePopup
      label="名詞詞性"
      title="看名詞是 der / die / das"
      closedCls="text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30"
      openCls="text-white bg-amber-500"
      icon={
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5v5.25M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 4.25h.008v.008H12v-.008z" />
        </svg>
      }
    >
      {nouns.map((n) => (
        <div key={n.lemma}>
          {n.genders.map((g) => (
            <span key={g} className={`inline-block px-1.5 py-0.5 rounded text-sm font-bold mr-1.5 ${GENDER_META[g].cls}`}>
              {GENDER_META[g].art}・{GENDER_META[g].zh}
            </span>
          ))}
          <b>{n.lemma}</b> {n.zh}
          {(n.plural || n.isPlural) && (
            <div className="text-sm text-gray-500 dark:text-gray-400">
              複數 die {n.plural}
              {n.isPlural && "（句子裡是複數）"}
            </div>
          )}
          {n.note && <div className="text-sm text-gray-500 dark:text-gray-400">{n.note}</div>}
        </div>
      ))}
      <div className="text-xs text-gray-400 border-t border-gray-100 dark:border-gray-700 pt-1.5">這是原本的詞性。句子裡的冠詞會隨格變化，例如 der → den、dem。</div>
    </SentencePopup>
  );
}
