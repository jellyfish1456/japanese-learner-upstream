import CopyButton from "../components/CopyButton";
import GenderButton from "../components/GenderButton";
import TransButton from "../components/TransButton";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { findTeile } from "../data/goethe";
import type { ExamTeil, ScriptLine } from "../data/goethe/types";
import { saveScore } from "../lib/goetheProgress";
import { speakScript, stopSpeaking } from "../lib/speech";
import { recordAction } from "../lib/streak";

const MODULE_NAME: Record<string, string> = { hoeren: "Hören 聽力", lesen: "Lesen 閱讀" };

function optCols(opts: string[]): string {
  const short = opts.every((o) => o.length <= 8);
  if (opts.length > 3 && short) return "grid-cols-4";
  if (opts.length === 2 && opts[0].length < 12) return "grid-cols-2";
  return "grid-cols-1";
}

function AudioButton({ script, limit, practice, id }: { script: ScriptLine[]; limit: number; practice: boolean; id: string }) {
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);
  const cancel = useRef<() => void>(() => {});
  const fallback = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      cancel.current();
      window.clearTimeout(fallback.current);
    },
    [],
  );

  const used = !practice && plays >= limit;
  const play = (rate: number) => {
    cancel.current();
    setPlaying(true);
    setPlays((p) => p + 1);
    cancel.current = speakScript(script, rate, () => setPlaying(false));
    // Some browsers never fire onend; unlock the button after the estimated duration.
    const chars = script.reduce((n, l) => n + l.text.length, 0);
    window.clearTimeout(fallback.current);
    fallback.current = window.setTimeout(() => setPlaying(false), (chars * 100) / rate + script.length * 400 + 3000);
  };

  return (
    <div className="flex items-center gap-2" data-audio={id}>
      <button
        disabled={used || playing}
        onClick={() => play(0.9)}
        className={`flex-1 py-2.5 rounded-xl font-bold text-white tap-active ${used ? "bg-gray-300 dark:bg-gray-600" : "bg-gradient-to-r from-cyan-500 to-blue-500"}`}
      >
        {playing ? "🔊 播放中⋯" : used ? "已播完" : "▶️ 播放"}
        {!practice && <span className="ml-1 text-xs font-normal opacity-90">（{Math.min(plays, limit)}/{limit}）</span>}
      </button>
      {practice && (
        <button disabled={playing} onClick={() => play(0.7)} className="px-3 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 tap-active">
          🐢 慢
        </button>
      )}
    </div>
  );
}

function Transcript({ script }: { script: ScriptLine[] }) {
  return (
    <div className="mt-2 text-sm bg-gray-50 dark:bg-gray-900/40 rounded-xl px-3 py-2 space-y-0.5">
      {script.map((l, i) => (
        <div key={i} className="flex items-start gap-1 text-gray-800 dark:text-gray-200">
          <span className="flex-1 min-w-0">
            <span className="text-xs font-bold text-gray-400 mr-1">{l.sp}</span>
            {l.text}
          </span>
          <GenderButton text={l.text} />
          <TransButton text={l.text} lang="de" />
          <CopyButton text={l.text} />
        </div>
      ))}
    </div>
  );
}

function TeilView({ t, practice, onDone }: { t: ExamTeil; practice: boolean; onDone: (correct: number, total: number) => void }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const total = t.items.length;
  const correct = t.items.filter((it, i) => answers[i] === it.a).length;
  const allAnswered = Object.keys(answers).length === total;
  const limit = t.plays ?? 2;

  return (
    <div>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="text-xs font-bold text-blue-600 dark:text-blue-400">
          {MODULE_NAME[t.module]} · Teil {t.teil}
          {t.module === "hoeren" && <span className="ml-2 text-orange-500">考試播放 {limit} 次</span>}
        </div>
        <div className="mt-1 text-base font-semibold text-gray-900 dark:text-gray-50">{t.aufgabe}</div>
        <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t.task}</div>
        {t.sharedAudio && (
          <div className="mt-3">
            <AudioButton script={t.sharedAudio} limit={limit} practice={practice} id={`${t.id}-shared`} />
            {submitted && <Transcript script={t.sharedAudio} />}
          </div>
        )}
      </div>

      {t.shared && (
        <div className="mt-3 space-y-2">
          {t.shared.map((s, i) => (
            <div key={i} className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-2xl p-4">
              {s.label && <div className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-1">{s.label}</div>}
              <p className="whitespace-pre-line text-base leading-relaxed text-gray-900 dark:text-gray-50">{s.text}</p>
            </div>
          ))}
        </div>
      )}
      {submitted && t.sharedZh && <p className="mt-2 whitespace-pre-line text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/40 rounded-xl px-3 py-2">{t.sharedZh}</p>}

      <div className="mt-3 space-y-3">
        {t.items.map((it, i) => {
          const picked = answers[i];
          return (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-start gap-2">
                <span className="text-sm font-bold text-gray-400 mt-0.5">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  {it.audio && (
                    <div className="mb-2">
                      <AudioButton script={it.audio} limit={limit} practice={practice} id={`${t.id}-${i}`} />
                    </div>
                  )}
                  {it.text && (
                    <div className="mb-2 whitespace-pre-line text-base bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2 text-gray-900 dark:text-gray-50">
                      {it.text}
                    </div>
                  )}
                  <div className="text-base font-semibold text-gray-900 dark:text-gray-50">{it.q}</div>
                </div>
              </div>
              <div className={`mt-2 grid gap-2 ${optCols(it.opts)}`}>
                {it.opts.map((o, oi) => {
                  const letter = it.opts.length === 3 ? `${"abc"[oi]}) ` : "";
                  let style = "bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200";
                  if (!submitted && picked === oi) style = "bg-blue-500 text-white border border-blue-500";
                  if (submitted) {
                    if (oi === it.a) style = "bg-emerald-500 text-white border border-emerald-500";
                    else if (oi === picked) style = "bg-orange-400 text-white border border-orange-400 line-through";
                    else style = "bg-gray-50 dark:bg-gray-900/40 text-gray-400 border border-gray-100 dark:border-gray-700";
                  }
                  return (
                    <button
                      key={oi}
                      disabled={submitted}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                      className={`px-3 py-2.5 rounded-xl text-sm font-medium tap-active ${it.opts.length > 3 ? "text-center" : "text-left"} ${style}`}
                    >
                      {letter}
                      {o}
                    </button>
                  );
                })}
              </div>
              {submitted && (
                <div className="mt-2">
                  {it.audio && <Transcript script={it.audio} />}
                  {it.zh && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{it.zh}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!submitted ? (
        <button
          disabled={!allAnswered}
          onClick={() => {
            setSubmitted(true);
            stopSpeaking();
          }}
          className="mt-4 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active disabled:opacity-40"
        >
          {allAnswered ? "交卷對答案" : `還有 ${total - Object.keys(answers).length} 題沒作答`}
        </button>
      ) : (
        <div className="mt-4">
          <div className="text-center text-lg font-bold text-gray-900 dark:text-gray-50">
            Teil {t.teil}：{correct} / {total}
          </div>
          <button onClick={() => onDone(correct, total)} className="mt-3 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active">
            下一步 →
          </button>
        </div>
      )}
    </div>
  );
}

export default function GoetheRunPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const level = (params.get("level") ?? "A1").toUpperCase();
  const module = params.get("module") ?? "lesen";
  const teilParam = params.get("teil");
  const [teile] = useState(() => findTeile(level, module, teilParam ? Number(teilParam) : undefined));
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<{ teil: number; correct: number; total: number }[]>([]);
  const [practice, setPractice] = useState(false);
  const recorded = useRef(false);
  const done = idx >= teile.length;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [idx]);

  useEffect(() => {
    if (done && !recorded.current && teile.length > 0) {
      recorded.current = true;
      recordAction();
    }
  }, [done, teile.length]);

  if (teile.length === 0) return <div className="text-center py-16 text-gray-400">找不到題目</div>;

  if (done) {
    const c = results.reduce((n, r) => n + r.correct, 0);
    const tot = results.reduce((n, r) => n + r.total, 0);
    const pct = Math.round((c / tot) * 100);
    return (
      <div className="pb-12 text-center pt-6">
        <div className="text-6xl">{pct >= 60 ? "🎉" : "💪"}</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">
          {MODULE_NAME[module]}：{pct} 分
        </h2>
        <p className={`mt-1 font-bold ${pct >= 60 ? "text-emerald-600 dark:text-emerald-400" : "text-orange-500"}`}>
          {pct >= 60 ? "達到 60 分及格線" : "還沒到 60 分及格線，再練一次！"}
        </p>
        <div className="mt-5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700 text-left">
          {results.map((r) => (
            <div key={r.teil} className="flex justify-between px-4 py-2.5">
              <span className="text-gray-700 dark:text-gray-200">Teil {r.teil}</span>
              <span className="font-bold tabular-nums text-gray-900 dark:text-gray-50">
                {r.correct} / {r.total}
              </span>
            </div>
          ))}
        </div>
        <button onClick={() => navigate(`/de/goethe?level=${level}`)} className="mt-6 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active">
          回歌德檢定
        </button>
      </div>
    );
  }

  const t = teile[idx];
  return (
    <div className="pb-12">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-bold text-gray-700 dark:text-gray-200">
          📝 Goethe {level} · {MODULE_NAME[module]}
        </span>
        <span className="text-sm text-gray-400 tabular-nums">
          {idx + 1} / {teile.length}
        </span>
      </div>
      {module === "hoeren" && (
        <label className="mb-3 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          <input type="checkbox" checked={practice} onChange={(e) => setPractice(e.target.checked)} className="w-4 h-4" />
          練習模式（不限播放次數、可慢速）
        </label>
      )}
      <TeilView
        key={t.id}
        t={t}
        practice={practice}
        onDone={(correct, total) => {
          saveScore(t.id, Math.round((correct / total) * 100));
          setResults((r) => [...r, { teil: t.teil, correct, total }]);
          setIdx((i) => i + 1);
        }}
      />
    </div>
  );
}
