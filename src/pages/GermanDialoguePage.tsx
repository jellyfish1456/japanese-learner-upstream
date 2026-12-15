import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import { ContinueCard, PrevNext } from "../components/ReadingPosition";
import { getReadState, markRead } from "../lib/lastRead";
import { findGermanDialogue, getGermanDialogues, type GermanDialogue } from "../data/germanDialogues";
import { GERMAN_LEVELS } from "../data/germanSections";
import { voiceForSpeaker } from "../lib/deAudio";
import { speak, stopSpeaking } from "../lib/speech";

const SPEAKER_STYLE: Record<string, string> = {
  A: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
  B: "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700",
  C: "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800",
};

type PlayMode = "idle" | "play" | "shadow";

function DialogueDetail({ d, level }: { d: GermanDialogue; level: string }) {
  const navigate = useNavigate();
  const [showZh, setShowZh] = useState(true);
  const [mode, setMode] = useState<PlayMode>("idle");
  const [current, setCurrent] = useState(-1);
  const runId = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const all = getGermanDialogues(level);
  const idx = all.findIndex((x) => x.id === d.id);
  const near = (i: number) => (all[i] ? { id: all[i].id, title: all[i].title, n: i + 1 } : undefined);
  useEffect(() => markRead(`dlg-de-${level.toLowerCase()}`, d.id), [d.id, level]);

  const stop = () => {
    runId.current++;
    window.clearTimeout(timer.current);
    stopSpeaking();
    setMode("idle");
    setCurrent(-1);
  };

  useEffect(
    () => () => {
      runId.current++;
      window.clearTimeout(timer.current);
      stopSpeaking();
    },
    [],
  );

  const run = (m: Exclude<PlayMode, "idle">) => {
    const id = ++runId.current;
    window.clearTimeout(timer.current);
    setMode(m);
    const step = (i: number) => {
      if (runId.current !== id) return;
      if (i >= d.lines.length) {
        setMode("idle");
        setCurrent(-1);
        return;
      }
      setCurrent(i);
      document.getElementById(`line-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      const started = performance.now();
      const speakers = [...new Set(d.lines.map((l) => l.speaker))];
      speak(d.lines[i].de, "de", m === "shadow" ? 0.85 : 0.9, () => {
        if (runId.current !== id) return;
        // Shadowing: leave a gap as long as the line (+ margin) for the learner to repeat it.
        const gap = m === "shadow" ? Math.max(1500, (performance.now() - started) * 1.3 + 500) : 400;
        timer.current = window.setTimeout(() => step(i + 1), gap);
      }, voiceForSpeaker(d.lines[i].speaker, speakers));
    };
    step(0);
  };

  return (
    <div className="pb-28">
      <div className="text-center pt-2">
        <div className="text-5xl">{d.emoji}</div>
        <h2 className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-50">
          {d.title} <span className="text-orange-500 tabular-nums">{idx + 1}</span>
          <span className="ml-1 text-sm font-medium text-gray-400 tabular-nums">/ {all.length}</span>
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{d.scene}</p>
      </div>

      <div className="mt-4 flex justify-end">
        <button onClick={() => setShowZh((v) => !v)} className="text-sm px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
          {showZh ? "隱藏中文" : "顯示中文"}
        </button>
      </div>

      <div className="mt-3 space-y-3">
        {d.lines.map((l, i) => (
          <div key={i} id={`line-${i}`} className={`flex ${l.speaker === "A" ? "justify-start" : "justify-end"}`}>
            <div
              className={`max-w-[88%] rounded-2xl border px-4 py-3 transition-all ${SPEAKER_STYLE[l.speaker] ?? SPEAKER_STYLE.B} ${
                current === i ? "ring-2 ring-orange-400 scale-[1.02]" : ""
              }`}
            >
              <div className="flex items-start gap-2">
                <span className="text-xs font-bold text-gray-400 mt-1">{l.speaker}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-base text-gray-900 dark:text-gray-50">{l.de}</div>
                  {showZh && <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{l.zh}</div>}
                </div>
                <SpeakButton text={l.de} lang="de" />
              </div>
              {mode === "shadow" && current === i && <div className="mt-1 text-xs font-bold text-orange-500">🗣️ 聽完跟著說</div>}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => navigate(`/drill/session?lang=de&level=${level.toUpperCase()}&topic=${d.id}&mode=speak`)}
        className="mt-6 w-full py-3 rounded-xl font-bold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 tap-active"
      >
        🗣️ 用短句特訓練這段（看中文說德文）
      </button>
      <PrevNext prev={near(idx - 1)} next={near(idx + 1)} onGo={(id) => navigate(`/de/dialogue/${level}/${id}`, { replace: true })} />

      <div className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-200 dark:border-gray-700 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="max-w-2xl mx-auto grid grid-cols-2 gap-3">
          {mode === "idle" ? (
            <>
              <button onClick={() => run("play")} className="py-3 rounded-xl font-bold bg-blue-500 text-white tap-active">
                ▶️ 全部播放
              </button>
              <button onClick={() => run("shadow")} className="py-3 rounded-xl font-bold bg-gradient-to-r from-red-500 to-pink-500 text-white tap-active">
                🗣️ 跟讀模式
              </button>
            </>
          ) : (
            <button onClick={stop} className="col-span-2 py-3 rounded-xl font-bold bg-gray-700 text-white tap-active">
              ⏹ 停止（{current + 1}/{d.lines.length}）
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GermanDialoguePage() {
  const { level = "a1", dialogueId } = useParams<{ level: string; dialogueId?: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [level, dialogueId]);

  if (dialogueId) {
    const d = findGermanDialogue(dialogueId);
    if (!d) return <div className="text-center py-16 text-gray-400">找不到這段對話</div>;
    return <DialogueDetail key={d.id} d={d} level={level} />;
  }

  const dialogues = getGermanDialogues(level);
  const { last, read } = getReadState(`dlg-de-${level.toLowerCase()}`);
  const lastIdx = dialogues.findIndex((d) => d.id === last);
  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">💬 德文日常對話</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">每段都可以全部播放、跟讀，或進短句特訓開口練</p>

      <div className="mt-4 grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {GERMAN_LEVELS.map((l) => (
          <button
            key={l.level}
            onClick={() => navigate(`/de/dialogue/${l.level.toLowerCase()}`, { replace: true })}
            className={`py-2 rounded-xl text-base font-bold tap-active ${
              l.level.toLowerCase() === level.toLowerCase() ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {lastIdx >= 0 && (
          <ContinueCard title={dialogues[lastIdx].title} n={lastIdx + 1} total={dialogues.length} onClick={() => navigate(`/de/dialogue/${level}/${dialogues[lastIdx].id}`)} />
        )}
        {dialogues.map((d, i) => (
          <button
            key={d.id}
            onClick={() => navigate(`/de/dialogue/${level}/${d.id}`)}
            className={`w-full bg-white dark:bg-gray-800 rounded-xl border ${i === lastIdx ? "border-orange-400" : "border-gray-200 dark:border-gray-700"} px-4 py-3 flex items-center gap-3 text-left tap-active`}
          >
            <span className="text-2xl w-8 text-center">{d.emoji}</span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-900 dark:text-gray-50">{d.title} <span className="text-orange-500 tabular-nums">{i + 1}</span></div>
              <div className="text-sm text-gray-500 dark:text-gray-400 truncate">{d.scene}</div>
            </div>
            <span className="text-xs text-gray-400">{read.has(d.id) && <span className="text-emerald-600 dark:text-emerald-400">✓ </span>}{d.lines.length} 句</span>
          </button>
        ))}
      </div>

      <button
        onClick={() => navigate(`/de/listening/${level}`)}
        className="mt-6 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-cyan-500 to-blue-500 text-white tap-active"
      >
        🎧 用這些句子做聽力練習
      </button>
    </div>
  );
}
