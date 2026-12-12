import { useRef, useState } from "react";
import { canRecognize, listenOnce, scoreSpeech, stopSpeaking, type ListenHandle } from "../lib/speech";
import { markHeard, passScore } from "../lib/speakingCoach";

/**
 * 🎤 跟著說: say the target sentence, get a 0–100 score and see which parts
 * the recogniser didn't catch (shown in red).
 */
export default function SayCheck({ target, lang, onScore, compact }: { target: string; lang: "ja" | "de"; onScore?: (score: number) => void; compact?: boolean }) {
  const [listening, setListening] = useState(false);
  const [res, setRes] = useState<{ score: number; best: string } | null>(null);
  const [err, setErr] = useState("");
  const handle = useRef<ListenHandle | null>(null);
  if (!canRecognize()) return null;

  const go = () => {
    if (listening) {
      handle.current?.stop();
      return;
    }
    stopSpeaking();
    setErr("");
    setListening(true);
    let h: ListenHandle;
    try {
      h = listenOnce(lang);
    } catch {
      setListening(false);
      setErr("麥克風啟動失敗，再按一次");
      return;
    }
    handle.current = h;
    h.result
      .then((alts) => {
        if (!alts.length) {
          setErr("沒聽到聲音，靠近麥克風再說一次");
          return;
        }
        const r = scoreSpeech(alts, target, lang);
        setRes(r);
        onScore?.(r.score);
      })
      .catch((e: Error) => setErr(e.message === "not-allowed" ? "請允許瀏覽器使用麥克風" : "辨識失敗，再試一次"))
      .finally(() => setListening(false));
  };

  const pass = res && res.score >= passScore(lang);
  return (
    <div className={compact ? "inline-flex flex-col" : ""}>
      <button
        onClick={go}
        className={`px-2.5 py-1 text-xs font-bold rounded-lg tap-active ${listening ? "bg-red-500 text-white animate-pulse" : "bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300"}`}
      >
        {listening ? "● 聆聽中（點一下結束）" : res ? "🎤 再說一次" : "🎤 跟著說"}
      </button>
      {err && <div className="mt-1 text-xs text-orange-500">{err}</div>}
      {res && (
        <div className="mt-1.5 text-sm">
          <span className={`font-bold ${pass ? "text-emerald-600 dark:text-emerald-400" : res.score >= 50 ? "text-blue-600 dark:text-blue-400" : "text-orange-500"}`}>
            {pass ? "🎉" : res.score >= 50 ? "👍" : "💪"} 發音 {res.score} 分
          </span>
          {!pass && (
            <div className="mt-0.5 leading-relaxed">
              {markHeard(target, res.best, lang).map((p, i) => (
                <span key={i} className={p.ok === false ? "text-red-500 underline decoration-wavy decoration-red-400" : p.ok ? "text-gray-800 dark:text-gray-100" : "text-gray-400"}>
                  {p.s}
                </span>
              ))}
              <div className="text-xs text-gray-400">紅色＝沒聽清楚的地方・聽到：{res.best}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
