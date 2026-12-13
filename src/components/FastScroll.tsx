import { useEffect, useRef, useState } from "react";

const TOP = 64; // below the 56px sticky header
const BOTTOM = 20;
const THUMB = 52;

/**
 * 拉 bar: a draggable fast-scroll handle on the right edge (user request 2026-12-13).
 * Appears on long pages while scrolling (or while dragged), fades after 1.5 s idle.
 */
export default function FastScroll() {
  const thumb = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ offset: number } | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let raf = 0;
    const geometry = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const track = window.innerHeight - TOP - BOTTOM - THUMB;
      return { max, track };
    };
    const place = () => {
      const { max, track } = geometry();
      if (thumb.current && max > 0) thumb.current.style.transform = `translateY(${TOP + (window.scrollY / max) * track}px)`;
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(place);
      const { max } = geometry();
      if (max < window.innerHeight * 1.5) {
        setVisible(false);
        return;
      }
      setVisible(true);
      window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => {
        if (!drag.current) setVisible(false);
      }, 1500);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", place);
    place();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", place);
      cancelAnimationFrame(raf);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  const scrollToY = (clientY: number) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const track = window.innerHeight - TOP - BOTTOM - THUMB;
    const ratio = Math.min(1, Math.max(0, (clientY - (drag.current?.offset ?? THUMB / 2) - TOP) / track));
    window.scrollTo({ top: ratio * max, behavior: "instant" });
  };

  return (
    <div
      ref={thumb}
      role="scrollbar"
      aria-label="拖曳快速捲動"
      aria-orientation="vertical"
      aria-valuenow={0}
      onPointerDown={(e) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* synthetic / already released pointer */
        }
        const r = e.currentTarget.getBoundingClientRect();
        drag.current = { offset: e.clientY - r.top };
        setDragging(true);
        window.clearTimeout(hideTimer.current);
      }}
      onPointerMove={(e) => {
        if (drag.current) scrollToY(e.clientY);
      }}
      onPointerUp={() => {
        drag.current = null;
        setDragging(false);
        hideTimer.current = window.setTimeout(() => setVisible(false), 1500);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
      }}
      style={{ height: THUMB, touchAction: "none", top: 0 }}
      className={`fixed right-0 z-40 w-9 flex items-center justify-end pr-1 transition-opacity duration-300 ${
        visible || dragging ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        className={`h-full rounded-full shadow-md flex flex-col items-center justify-center gap-0.5 transition-all ${
          dragging ? "w-4 bg-blue-500" : "w-3 bg-gray-500/70 dark:bg-gray-400/70"
        }`}
      >
        <span className="block w-1.5 h-px bg-white/90" />
        <span className="block w-1.5 h-px bg-white/90" />
        <span className="block w-1.5 h-px bg-white/90" />
      </div>
    </div>
  );
}
