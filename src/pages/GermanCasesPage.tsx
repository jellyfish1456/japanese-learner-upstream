import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ClozeQuiz, { type ClozeItem } from "../components/ClozeQuiz";
import GrammarTableView from "../components/GrammarTableView";
import { findTable } from "../data/germanTables";

const CASE_TABLES = ["def-article", "indef-article", "kein", "personal-pronouns", "prep-cases", "two-way", "adj-definite", "adj-indefinite"];

const QUIZ: ClozeItem[] = [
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

export default function GermanCasesPage() {
  const [quiz, setQuiz] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [quiz]);

  if (quiz) {
    return (
      <div className="pb-12">
        <ClozeQuiz items={QUIZ} size={ROUND} onExit={() => setQuiz(false)} />
      </div>
    );
  }

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🧩 格變化 Kasus</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">主格做主詞、受格是動作對象、與格是「給誰」、屬格是「誰的」</p>

      <button onClick={() => setQuiz(true)} className="mt-4 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-amber-500 to-red-500 text-white tap-active shadow-sm">
        ✏️ 冠詞填空測驗（{ROUND} 題）
      </button>

      <div className="mt-5 space-y-4">
        {CASE_TABLES.map((id) => {
          const t = findTable(id);
          return t ? <GrammarTableView key={id} t={t} /> : null;
        })}
      </div>
      <button onClick={() => navigate("/de/tables")} className="mt-5 w-full py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">
        📊 看全部文法表格
      </button>
    </div>
  );
}
