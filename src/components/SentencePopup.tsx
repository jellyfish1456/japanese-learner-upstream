import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface Props {
  label: string;
  title: string;
  /** colours of the button while closed / open */
  closedCls: string;
  openCls: string;
  icon: ReactNode;
  children: ReactNode;
}

/** A round button in the 🔊 group that opens a small box right beside the sentence (❗, D, J). */
export default function SentencePopup({ label, title, closedCls, openCls, icon, children }: Props) {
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

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pos) return setPos(null);
    const r = btn.current!.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
    // keep the sentence itself readable: open under the button, or above the whole tool group
    const below = window.innerHeight - r.bottom;
    const top = (btn.current!.closest(".fl-keep") ?? btn.current!).getBoundingClientRect().top;
    setPos(below >= Math.min(260, top) ? { top: r.bottom + 4, left, width, maxHeight: below - 16 } : { bottom: window.innerHeight - top + 4, left, width, maxHeight: top - 16 });
  };

  return (
    <>
      <button ref={btn} onClick={toggle} aria-label={label} aria-expanded={!!pos} title={title} className={`p-1.5 rounded-full tap-active flex-shrink-0 transition-colors ${pos ? openCls : closedCls}`}>
        {icon}
      </button>
      {pos &&
        createPortal(
          <div
            ref={box}
            role="dialog"
            aria-label={label}
            style={pos}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 overflow-y-auto rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2.5 text-left text-base text-gray-800 dark:text-gray-100 space-y-2"
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}
