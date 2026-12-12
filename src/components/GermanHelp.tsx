import { useState } from "react";
import { ROLE_META, type Seg } from "../data/duo";
import { GENDER_META, lookupDe } from "../data/duoGerman";

const CASE_NAME = { nom: "第一格 Nominativ", akk: "第四格 Akkusativ", dat: "第三格 Dativ" } as const;
const PREPS = ["mit", "auf", "nach", "zu", "für"];

/**
 * 📖 德文文法: for learners whose German is weaker — every noun with its article / gender /
 * plural, every verb with its infinitive and person, what each article form means, and
 * (when the sentence has role blocks) which case each phrase is in.
 */
export default function GermanHelp({ text, segs }: { text: string; segs?: Seg[] }) {
  const [open, setOpen] = useState(false);
  const words = [...new Set(text.split(/[^\p{L}']+/u).filter(Boolean))];
  return (
    <div className="font-sans">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="px-2 py-0.5 text-xs font-bold rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 tap-active"
      >
        📖 德文文法{open ? " ▲" : ""}
      </button>
      {open && (
        <div className="mt-1.5 rounded-xl bg-white/80 dark:bg-gray-900/60 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm space-y-1.5 text-gray-800 dark:text-gray-100">
          {segs?.some(([, r]) => r && r !== "verb") && (
            <div className="space-y-0.5 pb-1.5 border-b border-slate-200 dark:border-slate-700">
              {segs
                .filter(([, r]) => r && r !== "verb")
                .map(([t, r]) => {
                  const prep = PREPS.find((p) => t.toLowerCase().split(/\s+/).includes(p));
                  return (
                    <div key={t}>
                      {ROLE_META[r!].dot} <b>{t.replace(/[.,!?]$/, "")}</b> → {CASE_NAME[r as keyof typeof CASE_NAME]}
                      {prep && <span className="text-gray-500 dark:text-gray-400">（因為介系詞 {prep}）</span>}
                    </div>
                  );
                })}
            </div>
          )}
          {words.map((w) => {
            const e = lookupDe(w);
            if (!e) return null;
            if (e.pos === "n") {
              const g = GENDER_META[e.g];
              return (
                <div key={w}>
                  <span className={`inline-block px-1.5 rounded text-xs font-bold mr-1 ${g.cls}`}>
                    {g.art}・{g.zh}
                  </span>
                  <b>{e.lemma}</b> {e.zh}
                  {e.pl && <span className="text-gray-500 dark:text-gray-400">・複數 {e.pl}</span>}
                  {e.note && <div className="text-xs text-gray-500 dark:text-gray-400 ml-1">💡 {e.note}</div>}
                </div>
              );
            }
            if (e.pos === "v")
              return (
                <div key={w}>
                  <span className="inline-block px-1.5 rounded text-xs font-bold mr-1 bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200">動詞</span>
                  <b>{w}</b> ← {e.inf}（{e.zh}）<span className="text-gray-500 dark:text-gray-400">・{e.form}</span>
                  {e.note && <div className="text-xs text-gray-500 dark:text-gray-400 ml-1">💡 {e.note}</div>}
                </div>
              );
            const label = { art: "冠詞", pron: "代名詞", prep: "介系詞", conj: "連接詞", adj: "形容詞", adv: "副詞", x: "" }[e.pos];
            return (
              <div key={w}>
                {label && <span className="inline-block px-1.5 rounded text-xs font-bold mr-1 bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{label}</span>}
                <b>{w}</b> {e.zh}
                {e.note && <span className="text-gray-500 dark:text-gray-400">・{e.note}</span>}
              </div>
            );
          })}
          <div className="text-[11px] text-gray-400">名詞顏色：der 陽性・die 陰性・das 中性・複數</div>
        </div>
      )}
    </div>
  );
}
