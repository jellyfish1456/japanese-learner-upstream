import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GENDER_META } from "../data/duoGerman";
import { nounsIn } from "../data/germanNouns";
import { loadSettings } from "../lib/storage";

/** ❗ next to every German sentence: der/die/das, plural and meaning of each noun in it */
export default function GenderButton({ text }: { text: string }) {
  const nouns = useMemo(() => nounsIn(text), [text]);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number; maxHeight: number } | null>(null);
  const btn = useRef<HTMLButtonElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!pos) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !box.current?.contains(t)) setPos(null);
    };
    const y0 = window.scrollY;
    const scroll = () => Math.abs(window.scrollY - y0) > 40 && setPos(null);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", scroll);
    };
  }, [pos]);

  if (!nouns.length || !loadSettings().showGenderButton) return null;

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pos) return setPos(null);
    const r = btn.current!.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
    const below = window.innerHeight - r.bottom;
    setPos(below >= r.top ? { top: r.bottom + 4, left, width, maxHeight: below - 16 } : { bottom: window.innerHeight - r.top + 4, left, width, maxHeight: r.top - 16 });
  };

  return (
    <>
      <button
        ref={btn}
        onClick={toggle}
        aria-label="名詞詞性"
        aria-expanded={!!pos}
        title="看名詞是 der / die / das"
        className={`p-1.5 rounded-full tap-active flex-shrink-0 transition-colors ${pos ? "text-white bg-amber-500" : "text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30"}`}
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5v5.25M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 4.25h.008v.008H12v-.008z" />
        </svg>
      </button>
      {pos &&
        createPortal(
          <div
            ref={box}
            role="dialog"
            aria-label="名詞詞性"
            style={pos}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 overflow-y-auto rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2.5 text-left text-base text-gray-800 dark:text-gray-100 space-y-2"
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
          </div>,
          document.body,
        )}
    </>
  );
}
