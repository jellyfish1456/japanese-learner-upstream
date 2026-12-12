import { useEffect, useState, type ReactNode } from "react";
import Furigana from "./Furigana";
import { ROLE_META, type Seg } from "../data/duo";
import { DUO_STAR_EVENT, itemKey, loadDuoStars, toggleDuoStar, type DuoLang, type Outcome } from "../lib/duoSrs";

/**
 * Domain separation (encoding specificity): Japanese always appears in a warm "Tokyo" panel
 * with a serif face, German in a cool "Berlin" panel with a sans face.
 */
export function Zone({ lang, children, className = "", title }: { lang: DuoLang; children: ReactNode; className?: string; title?: ReactNode }) {
  const ja = lang === "ja";
  return (
    <div
      className={`rounded-2xl border px-3.5 py-3 ${
        ja
          ? "bg-amber-50 border-amber-200 dark:bg-stone-800 dark:border-amber-900/60 font-serif"
          : "bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-600 font-sans"
      } ${className}`}
    >
      <div className={`text-xs font-bold font-sans ${ja ? "text-red-700 dark:text-red-300" : "text-slate-700 dark:text-slate-200"}`}>
        {ja ? "🗼 東京・日本語" : "🐻 Berlin・Deutsch"}
        {title && <span className="ml-1 font-normal opacity-80">{title}</span>}
      </div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/** One block; coloured by grammatical role when `color` is on (scaffolding level 1). */
export function Block({ seg, lang, color, furigana, onClick, dim }: { seg: Seg; lang: DuoLang; color: boolean; furigana?: boolean; onClick?: () => void; dim?: boolean }) {
  const [t, role] = seg;
  const cls = color && role ? ROLE_META[role].cls : "bg-white text-gray-900 border-gray-300 dark:bg-gray-700 dark:text-gray-50 dark:border-gray-600";
  const body = lang === "ja" && furigana ? <Furigana text={t} /> : t;
  const base = `inline-block px-2.5 py-1.5 rounded-lg border text-base leading-relaxed ${cls} ${dim ? "opacity-30" : ""}`;
  return onClick ? (
    <button onClick={onClick} disabled={dim} className={`${base} tap-active`}>
      {body}
    </button>
  ) : (
    <span className={base}>{body}</span>
  );
}

/** A full sentence as coloured blocks (answer view). */
export function SegLine({ segs, lang, furigana = true }: { segs: Seg[]; lang: DuoLang; furigana?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1">
      {segs.map((s, i) => (
        <Block key={i} seg={s} lang={lang} color furigana={furigana} />
      ))}
    </div>
  );
}

export function RoleLegend() {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
      {Object.values(ROLE_META).map((r) => (
        <span key={r.label}>
          {r.dot} {r.label}：{r.de}／{r.ja}
        </span>
      ))}
    </div>
  );
}

/** Metacognitive calibration: the check button itself asks how sure you are. */
export function ConfidenceButtons({ onPick, disabled, label = "看答案" }: { onPick: (confident: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <button disabled={disabled} onClick={() => onPick(true)} className="py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-500 to-blue-500 text-white tap-active disabled:opacity-40">
        😎 我有把握・{label}
      </button>
      <button disabled={disabled} onClick={() => onPick(false)} className="py-3 rounded-xl font-bold bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-100 tap-active disabled:opacity-40">
        🤔 我用猜的・{label}
      </button>
    </div>
  );
}

const OUTCOME: Record<Outcome, { cls: string; text: string }> = {
  levelUp: { cls: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800", text: "✓ 答對！隔了一天還記得，熟練度 +1 ⬆️" },
  notYet: { cls: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800", text: "✓ 答對！不過剛學完的答對還不算數——隔天再答對才會升級（避免流暢性錯覺）。" },
  guessed: { cls: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-800", text: "✓ 猜對了，但用猜的不加熟練度，明天再考一次。" },
  risk: { cls: "bg-red-50 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-200 dark:border-red-800", text: "⚠️ 高危錯覺點：你很有把握卻答錯了——這裡容易憑直覺誤判。記住這個落差，很快會再考你一次。" },
  wrong: { cls: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-800", text: "✗ 沒關係，錯的很快會再考你一次。" },
};

export function OutcomeBanner({ outcome }: { outcome: Outcome }) {
  const o = OUTCOME[outcome];
  return <div className={`rounded-xl border px-3 py-2 text-sm font-bold ${o.cls}`}>{o.text}</div>;
}

/** ☆/⭐ for any bilingual practice item (stored per item, e.g. "case:c1"). */
export function DuoStar({ k, className = "" }: { k: string; className?: string }) {
  const [on, setOn] = useState(() => loadDuoStars().has(itemKey(k)));
  useEffect(() => {
    const sync = () => setOn(loadDuoStars().has(itemKey(k)));
    sync();
    window.addEventListener(DUO_STAR_EVENT, sync);
    return () => window.removeEventListener(DUO_STAR_EVENT, sync);
  }, [k]);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        setOn(toggleDuoStar(k));
      }}
      aria-label={on ? "取消星號" : "加星號"}
      title={on ? "取消星號" : "加星號，之後在「⭐ 星號複習」複習"}
      className={`shrink-0 px-1.5 text-xl leading-none tap-active ${on ? "text-amber-400" : "text-gray-300 dark:text-gray-600"} ${className}`}
    >
      {on ? "★" : "☆"}
    </button>
  );
}
