import { useEffect, useRef, useState } from "react";
import SpeakButton from "../components/SpeakButton";
import { recordAction } from "../lib/streak";
import { speak } from "../lib/speech";

const CASES = ["主格 Nom.", "受格 Akk.", "與格 Dat.", "屬格 Gen."];
const COLS = ["陽性 m", "陰性 f", "中性 n", "複數 pl"];

const TABLES: { title: string; rows: string[][] }[] = [
  {
    title: "定冠詞 der / die / das",
    rows: [
      ["der", "die", "das", "die"],
      ["den", "die", "das", "die"],
      ["dem", "der", "dem", "den (+n)"],
      ["des (+s)", "der", "des (+s)", "der"],
    ],
  },
  {
    title: "不定冠詞 ein / kein / mein",
    rows: [
      ["ein", "eine", "ein", "keine"],
      ["einen", "eine", "ein", "keine"],
      ["einem", "einer", "einem", "keinen (+n)"],
      ["eines (+s)", "einer", "eines (+s)", "keiner"],
    ],
  },
];

const PRONOUNS: string[][] = [
  ["ich", "mich", "mir"],
  ["du", "dich", "dir"],
  ["er", "ihn", "ihm"],
  ["sie", "sie", "ihr"],
  ["es", "es", "ihm"],
  ["wir", "uns", "uns"],
  ["ihr", "euch", "euch"],
  ["sie / Sie", "sie / Sie", "ihnen / Ihnen"],
];

const PREPS: { label: string; color: string; items: string }[] = [
  { label: "+ 受格", color: "text-blue-600 dark:text-blue-400", items: "durch, für, gegen, ohne, um, bis" },
  { label: "+ 與格", color: "text-emerald-600 dark:text-emerald-400", items: "aus, bei, mit, nach, seit, von, zu, gegenüber" },
  { label: "雙向（wohin 受格／wo 與格）", color: "text-amber-600 dark:text-amber-400", items: "in, an, auf, über, unter, vor, hinter, neben, zwischen" },
  { label: "+ 屬格", color: "text-purple-600 dark:text-purple-400", items: "wegen, trotz, während, statt, innerhalb" },
];

interface Item {
  s: string; // sentence with ___
  a: string;
  opts: string[];
  why: string;
}

const QUIZ: Item[] = [
  { s: "Ich kaufe ___ Apfel.", a: "einen", opts: ["ein", "einen", "einem"], why: "kaufen + 受格；der Apfel 陽性 → einen" },
  { s: "Ich fahre mit ___ Bus.", a: "dem", opts: ["den", "dem", "der"], why: "mit + 與格；der Bus → dem" },
  { s: "Das Geschenk ist für ___ Mutter.", a: "meine", opts: ["meine", "meiner", "meinen"], why: "für + 受格；die Mutter 陰性受格不變 → meine" },
  { s: "Ich helfe ___ Kind.", a: "dem", opts: ["das", "dem", "den"], why: "helfen + 與格；das Kind → dem" },
  { s: "Wir gehen in ___ Park.", a: "den", opts: ["den", "dem", "der"], why: "in + 方向（wohin）→ 受格；der Park → den" },
  { s: "Wir sind in ___ Park.", a: "dem", opts: ["den", "dem", "das"], why: "in + 位置（wo）→ 與格；der Park → dem（= im Park）" },
  { s: "Ich habe ___ Zeit.", a: "keine", opts: ["kein", "keine", "keinen"], why: "die Zeit 陰性受格 → keine" },
  { s: "Ich habe ___ Hunger.", a: "keinen", opts: ["kein", "keine", "keinen"], why: "der Hunger 陽性受格 → keinen" },
  { s: "Das Buch liegt auf ___ Tisch.", a: "dem", opts: ["den", "dem", "der"], why: "liegen 表位置 → 與格；der Tisch → dem" },
  { s: "Ich lege das Buch auf ___ Tisch.", a: "den", opts: ["den", "dem", "der"], why: "legen 表移動 → 受格；der Tisch → den" },
  { s: "Das Kleid gefällt ___.", a: "mir", opts: ["mich", "mir", "ich"], why: "gefallen + 與格 → mir" },
  { s: "Kannst du ___ helfen?", a: "mir", opts: ["mich", "mir", "ich"], why: "helfen + 與格 → mir" },
  { s: "Ich liebe ___.", a: "dich", opts: ["dich", "dir", "du"], why: "lieben + 受格 → dich" },
  { s: "Ich wohne bei ___ Eltern.", a: "meinen", opts: ["meine", "meinen", "meiner"], why: "bei + 與格；複數與格 → meinen" },
  { s: "Er kommt aus ___ Schweiz.", a: "der", opts: ["die", "der", "dem"], why: "aus + 與格；die Schweiz 陰性 → der" },
  { s: "Ich gehe ohne ___ Freund.", a: "meinen", opts: ["mein", "meinen", "meinem"], why: "ohne + 受格；der Freund → meinen" },
  { s: "Seit ___ Jahr lerne ich Deutsch.", a: "einem", opts: ["ein", "einem", "einen"], why: "seit + 與格；das Jahr → einem" },
  { s: "Ich gebe ___ Frau das Buch.", a: "der", opts: ["die", "der", "den"], why: "間接受詞 → 與格；die Frau → der" },
  { s: "Wegen ___ Regens bleiben wir hier.", a: "des", opts: ["dem", "des", "den"], why: "wegen + 屬格；der Regen → des Regens" },
  { s: "Das ist das Auto ___ Vaters.", a: "meines", opts: ["mein", "meinem", "meines"], why: "所屬 → 屬格；der Vater → meines Vaters" },
  { s: "Ich frage ___ Lehrer.", a: "den", opts: ["der", "den", "dem"], why: "fragen + 受格；der Lehrer → den" },
  { s: "Ich danke ___ für die Hilfe.", a: "Ihnen", opts: ["Sie", "Ihnen", "Ihr"], why: "danken + 與格 → Ihnen" },
  { s: "Die Lampe hängt über ___ Tisch.", a: "dem", opts: ["den", "dem", "der"], why: "hängen（位置）→ 與格 → dem" },
  { s: "Ich gehe zu ___ Ärztin.", a: "der", opts: ["die", "der", "den"], why: "zu + 與格；die Ärztin → der（= zur）" },
  { s: "Er wartet auf ___ Bus.", a: "den", opts: ["den", "dem", "der"], why: "warten auf + 受格 → den" },
  { s: "Ich denke oft an ___ Familie.", a: "meine", opts: ["meine", "meiner", "meinen"], why: "denken an + 受格；die Familie → meine" },
  { s: "Ich träume von ___ Urlaub.", a: "einem", opts: ["ein", "einen", "einem"], why: "von + 與格；der Urlaub → einem" },
  { s: "Das Handy gehört ___.", a: "ihm", opts: ["er", "ihn", "ihm"], why: "gehören + 與格 → ihm" },
  { s: "Ich sehe ___ nicht.", a: "ihn", opts: ["er", "ihn", "ihm"], why: "sehen + 受格 → ihn" },
  { s: "Wir fahren durch ___ Stadt.", a: "die", opts: ["die", "der", "den"], why: "durch + 受格；die Stadt 陰性不變" },
];

const ROUND = 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Quiz({ onExit }: { onExit: () => void }) {
  const [items, setItems] = useState(() => shuffle(QUIZ).slice(0, ROUND));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const recorded = useRef(false);
  const done = idx >= items.length;

  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true;
      recordAction();
    }
  }, [done]);

  if (done) {
    return (
      <div className="text-center pt-8">
        <div className="text-6xl">{score === items.length ? "🏆" : "💪"}</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">{score} / {items.length} 答對</h2>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onExit} className="py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">返回</button>
          <button
            onClick={() => {
              setItems(shuffle(QUIZ).slice(0, ROUND));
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

  const it = items[idx];
  const full = it.s.replace("___", it.a);
  const [before, after] = it.s.split("___");
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={onExit} className="text-sm text-gray-500 dark:text-gray-400">✕ 結束</button>
        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{idx + 1} / {items.length}</span>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 text-center">
        <div className="text-2xl font-bold text-gray-900 dark:text-gray-50 leading-relaxed">
          {before}
          <span className={`inline-block min-w-[3.5rem] border-b-2 ${picked ? "border-emerald-500 text-emerald-600 dark:text-emerald-400" : "border-gray-300 dark:border-gray-600"}`}>
            {picked ? it.a : " "}
          </span>
          {after}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {it.opts.map((o) => {
          const style = !picked
            ? "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-50"
            : o === it.a
            ? "bg-emerald-500 text-white"
            : o === picked
            ? "bg-orange-400 text-white line-through"
            : "bg-gray-100 dark:bg-gray-700 text-gray-400";
          return (
            <button
              key={o}
              onClick={() => {
                if (picked) return;
                setPicked(o);
                if (o === it.a) setScore((s) => s + 1);
                speak(full, "de");
              }}
              className={`py-4 rounded-xl text-lg font-bold tap-active ${style}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-4 space-y-3">
          <div className="text-sm bg-sky-50 dark:bg-sky-900/20 text-sky-800 dark:text-sky-200 rounded-xl px-4 py-3 flex items-start gap-2">
            <span className="flex-1">💡 {it.why}</span>
            <SpeakButton text={full} lang="de" />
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

export default function GermanCasesPage() {
  const [quiz, setQuiz] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [quiz]);

  if (quiz) {
    return (
      <div className="pb-12">
        <Quiz onExit={() => setQuiz(false)} />
      </div>
    );
  }

  const card = "bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4";
  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🧩 格變化 Kasus</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">主格做主詞、受格是動作對象、與格是「給誰」、屬格是「誰的」</p>

      <button onClick={() => setQuiz(true)} className="mt-4 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-amber-500 to-red-500 text-white tap-active shadow-sm">
        ✏️ 冠詞填空測驗（{ROUND} 題）
      </button>

      {TABLES.map((t) => (
        <div key={t.title} className={`${card} mt-5 overflow-x-auto`}>
          <h3 className="font-bold text-gray-900 dark:text-gray-50 mb-2">{t.title}</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-400">
                <th className="text-left font-normal pb-1"></th>
                {COLS.map((c) => (
                  <th key={c} className="font-normal pb-1">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r, i) => (
                <tr key={i} className="border-t border-gray-100 dark:border-gray-700">
                  <td className="py-2 pr-2 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">{CASES[i]}</td>
                  {r.map((c, j) => (
                    <td key={j} className={`py-2 text-center font-semibold ${i === 1 && j === 0 ? "text-blue-600 dark:text-blue-400" : "text-gray-900 dark:text-gray-50"}`}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">受格只有陽性會變（der → den），其他照抄主格。</p>

      <div className={`${card} mt-5`}>
        <h3 className="font-bold text-gray-900 dark:text-gray-50 mb-2">人稱代名詞</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-400">
              <th className="font-normal text-left pb-1">主格</th>
              <th className="font-normal text-left pb-1">受格</th>
              <th className="font-normal text-left pb-1">與格</th>
            </tr>
          </thead>
          <tbody>
            {PRONOUNS.map((r) => (
              <tr key={r[0]} className="border-t border-gray-100 dark:border-gray-700">
                {r.map((c, j) => (
                  <td key={j} className="py-1.5 font-semibold text-gray-900 dark:text-gray-50">{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={`${card} mt-5 space-y-3`}>
        <h3 className="font-bold text-gray-900 dark:text-gray-50">介系詞接第幾格</h3>
        {PREPS.map((p) => (
          <div key={p.label}>
            <div className={`text-sm font-bold ${p.color}`}>{p.label}</div>
            <div className="text-base text-gray-800 dark:text-gray-200">{p.items}</div>
          </div>
        ))}
        <p className="text-xs text-gray-400 dark:text-gray-500">口訣：與格 aus-bei-mit-nach-seit-von-zu；受格 durch-für-gegen-ohne-um</p>
      </div>

      <div className={`${card} mt-5`}>
        <h3 className="font-bold text-gray-900 dark:text-gray-50 mb-2">形容詞詞尾（定冠詞後）</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-400">
              <th className="text-left font-normal pb-1"></th>
              {COLS.map((c) => (
                <th key={c} className="font-normal pb-1">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ["-e", "-e", "-e", "-en"],
              ["-en", "-e", "-e", "-en"],
              ["-en", "-en", "-en", "-en"],
              ["-en", "-en", "-en", "-en"],
            ].map((r, i) => (
              <tr key={i} className="border-t border-gray-100 dark:border-gray-700">
                <td className="py-2 pr-2 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">{CASES[i]}</td>
                {r.map((c, j) => (
                  <td key={j} className={`py-2 text-center font-semibold ${c === "-e" ? "text-rose-600 dark:text-rose-400" : "text-gray-900 dark:text-gray-50"}`}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">只有 5 個位置是 -e，其餘全部 -en。例：der alte Mann / den alten Mann / mit dem alten Mann</p>
      </div>
    </div>
  );
}
