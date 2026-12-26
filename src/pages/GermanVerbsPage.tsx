import { useEffect, useRef, useState } from "react";
import HideCover from "../components/HideCover";
import SpeakButton from "../components/SpeakButton";
import { recordAction } from "../lib/streak";
import { speak } from "../lib/speech";

interface Verb {
  id: string;
  level: string;
  inf: string;
  zh: string;
  present: string[];
  prateritum: string;
  aux: string;
  partizip: string;
}

const VERBS = Object.values(import.meta.glob<{ verbs: Verb[] }>("../../data/german/verbs.json", { eager: true, import: "default" }))[0]?.verbs ?? [];
const PRONOUNS = ["ich", "du", "er/sie/es", "wir", "ihr", "sie/Sie"];
const LEVELS = ["A1", "A2", "B1"];
const QUIZ_SIZE = 10;

function auxForm(aux: string, i: number): string {
  const sein = ["bin", "bist", "ist", "sind", "seid", "sind"];
  const haben = ["habe", "hast", "hat", "haben", "habt", "haben"];
  return (aux === "sein" ? sein : haben)[i];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Question {
  verb: Verb;
  kind: "present" | "perfekt";
  person: number;
  prompt: string;
  answer: string;
  options: string[];
}

function makeQuestions(level: string | null): Question[] {
  const pool = VERBS.filter((v) => !level || v.level === level);
  return shuffle(pool)
    .slice(0, QUIZ_SIZE)
    .map((v) => {
      const persons = v.present.map((f, i) => (f === "—" ? -1 : i)).filter((i) => i >= 0);
      const person = persons[Math.floor(Math.random() * persons.length)];
      const perfekt = (v.aux === "haben" || v.aux === "sein") && Math.random() < 0.4;
      if (perfekt) {
        const right = auxForm(v.aux, person);
        const wrong = auxForm(v.aux === "sein" ? "haben" : "sein", person);
        return { verb: v, kind: "perfekt", person, prompt: `${PRONOUNS[person].split("/")[0]} ___ … ${v.partizip}`, answer: right, options: shuffle([right, wrong]) };
      }
      const answer = v.present[person];
      const distractors = [...new Set(v.present.filter((f) => f !== answer && f !== "—"))];
      if (!distractors.includes(v.inf) && v.inf !== answer) distractors.push(v.inf);
      return { verb: v, kind: "present", person, prompt: `${PRONOUNS[person].split("/")[0]} ___`, answer, options: shuffle([answer, ...shuffle(distractors).slice(0, 3)]) };
    });
}

function ConjTable({ v }: { v: Verb }) {
  return (
    <div className="space-y-2">
      <table className="w-full text-base">
        <tbody>
          {v.present.map((f, i) => (
            <tr key={i} className="border-b border-gray-100 dark:border-gray-700 last:border-0">
              <td className="py-1.5 pr-3 text-sm text-gray-500 dark:text-gray-400 w-24">{PRONOUNS[i]}</td>
              <td className="py-1.5 font-semibold text-gray-900 dark:text-gray-50">{f}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="bg-gray-50 dark:bg-gray-900/40 rounded-xl p-2.5">
          <div className="text-xs text-gray-400">過去式（er）</div>
          <div className="font-semibold text-gray-900 dark:text-gray-50">{v.prateritum}</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-900/40 rounded-xl p-2.5">
          <div className="text-xs text-gray-400">完成式（er）</div>
          <div className="font-semibold text-gray-900 dark:text-gray-50">
            <span className={v.aux === "sein" ? "text-rose-600 dark:text-rose-400" : "text-blue-600 dark:text-blue-400"}>{v.aux === "sein" ? "ist" : v.aux === "haben" ? "hat" : "hat/ist"}</span> {v.partizip}
          </div>
        </div>
      </div>
    </div>
  );
}

function Quiz({ level, onExit }: { level: string | null; onExit: () => void }) {
  const [qs, setQs] = useState(() => makeQuestions(level));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const recorded = useRef(false);
  const done = idx >= qs.length;

  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true;
      recordAction();
    }
  }, [done]);

  if (done) {
    return (
      <div className="text-center pt-8">
        <div className="text-6xl">{score === qs.length ? "🏆" : "💪"}</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">{score} / {qs.length} 答對</h2>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onExit} className="py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">返回</button>
          <button
            onClick={() => {
              setQs(makeQuestions(level));
              setIdx(0);
              setScore(0);
              recorded.current = false;
            }}
            className="py-3 rounded-xl font-bold bg-blue-500 text-white tap-active"
          >
            再來一回
          </button>
        </div>
      </div>
    );
  }

  const q = qs[idx];
  const pick = (o: string) => {
    if (picked) return;
    setPicked(o);
    if (o === q.answer) setScore((s) => s + 1);
    const subj = PRONOUNS[q.person].split("/")[0];
    speak(q.kind === "perfekt" ? `${subj} ${q.answer} ${q.verb.partizip}` : `${subj} ${q.answer}`, "de");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={onExit} className="text-sm text-gray-500 dark:text-gray-400">✕ 結束</button>
        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{idx + 1} / {qs.length}</span>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 text-center">
        <div className="text-xs font-semibold text-gray-400">{q.kind === "perfekt" ? "完成式：haben 還是 sein？" : "現在式變化"}</div>
        <div className="mt-2 text-lg text-gray-500 dark:text-gray-400">
          {q.verb.inf}（{q.verb.zh}）
        </div>
        <div className="mt-3 text-3xl font-bold text-gray-900 dark:text-gray-50">{q.prompt}</div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {q.options.map((o) => {
          const style = !picked
            ? "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
            : o === q.answer
            ? "bg-emerald-500 text-white"
            : o === picked
            ? "bg-orange-400 text-white line-through"
            : "bg-gray-100 dark:bg-gray-700 text-gray-400";
          return (
            <button key={o} onClick={() => pick(o)} className={`py-4 px-2 rounded-xl text-lg font-bold tap-active ${style}`}>
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-4 space-y-3">
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <ConjTable v={q.verb} />
          </div>
          <button
            onClick={() => {
              setPicked(null);
              setIdx((i) => i + 1);
            }}
            className="w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white tap-active"
          >
            下一題
          </button>
        </div>
      )}
    </div>
  );
}

export default function GermanVerbsPage() {
  const [level, setLevel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [quiz, setQuiz] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [quiz]);

  if (quiz) {
    return (
      <div className="pb-12">
        <Quiz level={level} onExit={() => setQuiz(false)} />
      </div>
    );
  }

  const s = q.trim().toLowerCase();
  const shown = VERBS.filter((v) => (!level || v.level === level) && (!s || v.inf.includes(s) || v.zh.includes(s)));

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🔄 動詞變化表</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
        {VERBS.length} 個常用動詞・完成式 <span className="text-blue-600 dark:text-blue-400">hat</span> /{" "}
        <span className="text-rose-600 dark:text-rose-400">ist</span> 用顏色區分
      </p>

      <div className="mt-4 flex gap-2">
        {[null, ...LEVELS].map((l) => (
          <button
            key={l ?? "all"}
            onClick={() => setLevel(l)}
            className={`flex-1 py-2 rounded-xl text-sm font-bold ${level === l ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"}`}
          >
            {l ?? "全部"}
          </button>
        ))}
      </div>

      <button onClick={() => setQuiz(true)} className="mt-3 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-rose-500 to-orange-500 text-white tap-active shadow-sm">
        ✏️ 動詞變化小測驗（{QUIZ_SIZE} 題）
      </button>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="搜尋動詞或中文"
        className="mt-4 w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-base text-gray-900 dark:text-gray-50"
      />

      <div className="mt-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
        {shown.map((v) => (
          <div key={v.id}>
            <div className="flex items-center gap-2 px-4 py-3">
              <button onClick={() => setOpen(open === v.id ? null : v.id)} className="flex-1 min-w-0 text-left">
                <div className="font-semibold text-gray-900 dark:text-gray-50">
                  {v.inf} <span className="text-xs font-normal text-gray-400">{v.level}</span>
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                  {v.zh}<span data-hide-with>・er {v.present[2]}</span>
                </div>
              </button>
              <SpeakButton text={v.inf} lang="de" />
            </div>
            {open === v.id && (
              <div className="px-4 pb-4">
                <HideCover lang="de">
                  <ConjTable v={v} />
                </HideCover>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
