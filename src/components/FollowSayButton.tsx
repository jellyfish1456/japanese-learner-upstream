import { useEffect, useRef, useState } from "react";
import { canRecognize, listenOnce, micErrorText, scoreSpeech, stopSpeaking, type ListenHandle, type SpeechLang } from "../lib/speech";
import { markHeard, passScore } from "../lib/speakingCoach";

/** Strip furigana markup 漢字《かんじ》 / ruby brackets so the recogniser target is plain text. */
const plain = (t: string) => t.replace(/《[^》]*》/g, "").replace(/[{}]/g, "");

/**
 * 🎤 small mic that sits next to every 🔊 (toggle in 設定): tap, say the line,
 * get a score bubble with the parts the recogniser missed in red.
 */
export default function FollowSayButton({ text, lang }: { text: string; lang: SpeechLang }) {
  const [listening, setListening] = useState(false);
  const [res, setRes] = useState<{ score: number; best: string } | null>(null);
  const [err, setErr] = useState("");
  const [live, setLive] = useState("");
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const handle = useRef<ListenHandle | null>(null);
  const btn = useRef<HTMLButtonElement | null>(null);
  const open = !!res || !!err || listening;
  // bubble is position:fixed (so it never gets clipped or pushed off-screen); close it when the
  // page is really scrolled (phones fire tiny scrolls when the mic/address bar kicks in)
  useEffect(() => {
    if (!open || listening) return;
    const y0 = window.scrollY;
    const close = () => {
      if (Math.abs(window.scrollY - y0) < 80) return;
      setRes(null);
      setErr("");
    };
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, [open, listening]);
  if (!canRecognize()) return null;
  const target = plain(text);

  const go = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (listening) {
      handle.current?.stop();
      return;
    }
    stopSpeaking();
    setErr("");
    setRes(null);
    setLive("");
    const r = btn.current?.getBoundingClientRect();
    if (r) {
      const w = Math.min(256, window.innerWidth - 16);
      setPos({ top: r.bottom + 4, left: Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) });
    }
    setListening(true);
    let h: ListenHandle;
    try {
      h = listenOnce(lang, undefined, setLive);
    } catch {
      setListening(false);
      setErr("麥克風啟動失敗，再按一次");
      return;
    }
    handle.current = h;
    h.result
      .then((alts) => {
        if (!alts.length) setErr("沒聽到聲音，靠近麥克風再說一次");
        else setRes(scoreSpeech(alts, target, lang));
      })
      .catch((e: Error) => setErr(micErrorText(e.message)))
      .finally(() => setListening(false));
  };

  const pass = res && res.score >= passScore(lang);
  return (
    <span className="relative inline-flex">
      <button
        ref={btn}
        onClick={go}
        aria-label="跟著說"
        title="🎤 跟著說"
        className={`p-1.5 rounded-full tap-active flex-shrink-0 transition-colors ${
          listening
            ? "text-white bg-red-500 animate-pulse"
            : res
              ? pass
                ? "text-emerald-500"
                : "text-orange-500"
              : "text-gray-400 dark:text-gray-500 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
        }`}
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
        </svg>
      </button>
      {open && pos && (
        <span
          style={{ top: pos.top, left: pos.left, width: Math.min(256, window.innerWidth - 16) }}
          onClick={(e) => {
            e.stopPropagation();
            setRes(null);
            setErr("");
          }}
          className="fixed z-50 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-left text-sm font-sans font-normal whitespace-normal cursor-pointer"
        >
          {listening ? (
            <span className="block text-red-500 font-bold">
              🎤 請說…<span className="block font-normal text-gray-700 dark:text-gray-200">{live || "（說完會自動停，或再按 🎤）"}</span>
            </span>
          ) : err ? (
            <span className="text-orange-500">{err}</span>
          ) : (
            res && (
              <>
                <span className={`block font-bold ${pass ? "text-emerald-600 dark:text-emerald-400" : res.score >= 50 ? "text-blue-600 dark:text-blue-400" : "text-orange-500"}`}>
                  {pass ? "🎉" : res.score >= 50 ? "👍" : "💪"} 發音 {res.score} 分
                </span>
                {!pass && (
                  <span className="block mt-0.5 leading-relaxed">
                    {markHeard(target, res.best, lang).map((p, i) => (
                      <span key={i} className={p.ok === false ? "text-red-500 underline decoration-wavy decoration-red-400" : p.ok ? "text-gray-800 dark:text-gray-100" : "text-gray-400"}>
                        {p.s}
                      </span>
                    ))}
                    <span className="block text-xs text-gray-400">紅色＝沒聽清楚・聽到：{res.best}</span>
                  </span>
                )}
                <span className="block text-[10px] text-gray-400 mt-0.5">點這裡關閉・再按 🎤 重唸</span>
              </>
            )
          )}
        </span>
      )}
    </span>
  );
}
