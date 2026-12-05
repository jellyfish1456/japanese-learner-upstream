import { useEffect, useState } from "react";
import { DAKUON, gradeKana, kanaList, loadKana, SEION, YOUON, type Kana, type KanaSet } from "../data/kana";
import { speak } from "../lib/speech";
import { recordAction } from "../lib/streak";

type Script = "h" | "k";
const SETS: { id: KanaSet; label: string }[] = [
  { id: "seion", label: "清音 46" },
  { id: "dakuon", label: "濁音・半濁音 25" },
  { id: "youon", label: "拗音 33" },
];

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function Cell({ k, script, level, wide }: { k: Kana | null; script: Script; level: number; wide?: boolean }) {
  if (!k) return <div />;
  const ch = k[script];
  const tone = level >= 2 ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700" : level === 1 ? "bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700" : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700";
  return (
    <button onClick={() => speak(k.h, "ja", 0.8)} className={`rounded-xl border py-1.5 text-center tap-active ${tone}`}>
      <div className={`${wide ? "text-xl" : "text-2xl"} font-bold text-gray-900 dark:text-gray-50 leading-tight`}>{ch}</div>
      <div className="text-[11px] text-gray-500 dark:text-gray-400">{k.r}</div>
    </button>
  );
}

function Quiz({ set, script, onExit }: { set: KanaSet; script: Script; onExit: () => void }) {
  const [qs] = useState(() => {
    const prog = loadKana();
    const all = kanaList(set);
    // Unlearned characters first, then the rest, 10 per round.
    const weak = shuffle(all.filter((k) => (prog[k[script]] ?? 0) < 2));
    const strong = shuffle(all.filter((k) => (prog[k[script]] ?? 0) >= 2));
    return [...weak, ...strong].slice(0, 10).map((k) => {
      const others = shuffle([...new Set(all.map((o) => o.r).filter((r) => r !== k.r))]).slice(0, 3);
      return { k, opts: shuffle([k.r, ...others]) };
    });
  });
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const done = idx >= qs.length;

  useEffect(() => {
    if (done) recordAction();
  }, [done]);

  if (done) {
    return (
      <div className="text-center pt-8">
        <div className="text-6xl">{score >= 8 ? "🎉" : "💪"}</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">
          {score} / {qs.length}
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">連續答對 2 次的字會在表上變綠色</p>
        <button onClick={onExit} className="mt-6 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active">
          回到五十音表
        </button>
      </div>
    );
  }

  const q = qs[idx];
  const pick = (o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === q.k.r;
    if (ok) setScore((s) => s + 1);
    gradeKana(q.k[script], ok);
    speak(q.k.h, "ja", 0.8);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={onExit} className="text-sm text-gray-500 dark:text-gray-400">
          ✕ 結束
        </button>
        <span className="text-sm text-gray-400 tabular-nums">
          {idx + 1} / {qs.length}
        </span>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-3xl border border-gray-200 dark:border-gray-700 py-10 text-center">
        <div className="text-8xl font-bold text-gray-900 dark:text-gray-50">{q.k[script]}</div>
        <p className="mt-3 text-sm text-gray-400">怎麼唸？</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {q.opts.map((o) => {
          const style = !picked
            ? "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
            : o === q.k.r
              ? "bg-emerald-500 text-white"
              : o === picked
                ? "bg-orange-400 text-white line-through"
                : "bg-gray-100 dark:bg-gray-700 text-gray-400";
          return (
            <button key={o} onClick={() => pick(o)} className={`py-4 rounded-xl text-xl font-bold tap-active ${style}`}>
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <button
          onClick={() => {
            setPicked(null);
            setIdx((i) => i + 1);
          }}
          className="mt-4 w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active"
        >
          下一題 →
        </button>
      )}
    </div>
  );
}

export default function KanaPage() {
  const [script, setScript] = useState<Script>("h");
  const [quiz, setQuiz] = useState<KanaSet | null>(null);
  const [prog, setProg] = useState(() => loadKana());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [quiz]);

  if (quiz)
    return (
      <Quiz
        set={quiz}
        script={script}
        onExit={() => {
          setProg(loadKana());
          setQuiz(null);
        }}
      />
    );

  const learned = (set: KanaSet) => kanaList(set).filter((k) => (prog[k[script]] ?? 0) >= 2).length;

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">あ 五十音</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">零基礎從這裡開始：點字聽發音，再用小測驗記起來</p>

      <div className="mt-4 grid grid-cols-2 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {(["h", "k"] as Script[]).map((s) => (
          <button
            key={s}
            onClick={() => setScript(s)}
            className={`py-2 rounded-xl text-base font-bold tap-active ${script === s ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"}`}
          >
            {s === "h" ? "平假名 ひらがな" : "片假名 カタカナ"}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {SETS.map((s) => (
          <button key={s.id} onClick={() => setQuiz(s.id)} className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white py-3 text-center tap-active shadow-sm">
            <div className="text-sm font-bold">✏️ 測驗</div>
            <div className="text-[11px] opacity-90 mt-0.5">{s.label}</div>
            <div className="text-[11px] opacity-90 tabular-nums">
              已記住 {learned(s.id)}/{kanaList(s.id).length}
            </div>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-400">🟩 已記住（連對 2 次） ・ 🟨 練習中 ・ 點任一字可聽發音</p>

      <h3 className="mt-5 mb-2 text-sm font-bold text-gray-500 dark:text-gray-400">清音</h3>
      <div className="grid grid-cols-5 gap-1.5">
        {SEION.flat().map((k, i) => (
          <Cell key={i} k={k} script={script} level={k ? (prog[k[script]] ?? 0) : 0} />
        ))}
      </div>

      <h3 className="mt-5 mb-2 text-sm font-bold text-gray-500 dark:text-gray-400">濁音・半濁音（加 ゛ ゜）</h3>
      <div className="grid grid-cols-5 gap-1.5">
        {DAKUON.flat().map((k, i) => (
          <Cell key={i} k={k} script={script} level={k ? (prog[k[script]] ?? 0) : 0} />
        ))}
      </div>

      <h3 className="mt-5 mb-2 text-sm font-bold text-gray-500 dark:text-gray-400">拗音（小 ゃゅょ）</h3>
      <div className="grid grid-cols-3 gap-1.5">
        {YOUON.flat().map((k, i) => (
          <Cell key={i} k={k} script={script} level={prog[k[script]] ?? 0} wide />
        ))}
      </div>

      <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4 text-sm text-gray-700 dark:text-gray-200 space-y-1">
        <div className="font-bold">💡 小提醒</div>
        <div>・小「っ」表示停頓一拍：きって（kitte 郵票）</div>
        <div>・長音：おかあさん、カタカナ用「ー」：コーヒー</div>
        <div>・は 當助詞唸 wa、へ 當助詞唸 e、を 唸 o</div>
      </div>
    </div>
  );
}
