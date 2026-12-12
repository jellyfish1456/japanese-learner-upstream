import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import Furigana from "../components/Furigana";
import SayCheck from "../components/SayCheck";
import { DuoStar, RoleLegend, SegLine, Zone } from "../components/DuoParts";
import { CASE_ITEMS, FALSE_FRIENDS, POLITE_ITEMS, deText, jaText, type CaseItem } from "../data/duo";
import GermanHelp from "../components/GermanHelp";

function Back() {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate("/")} className="mb-3 text-sm text-blue-600 dark:text-blue-400 tap-active">
      ‹ 雙語專區
    </button>
  );
}

function PracticeButton({ to, label }: { to: string; label: string }) {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate(to)} className="mt-4 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-indigo-500 to-blue-500 text-white tap-active">
      {label}
    </button>
  );
}

// ── 🧱 格位／助詞 同色對照表 ─────────────────────────────────────────────────
function Blocks() {
  const [cat, setCat] = useState<CaseItem["cat"]>("case");
  const list = CASE_ITEMS.filter((x) => x.cat === cat);
  const tabs: [CaseItem["cat"], string][] = [
    ["case", "🧱 對得上的"],
    ["trap", "🪤 陷阱"],
    ["verb", "⏩ 動詞句尾"],
  ];
  return (
    <div className="pb-12">
      <Back />
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🧱 格位 ↔ 助詞 同色對照</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        德文靠冠詞變格、日文靠助詞，都在標記「誰對誰做什麼」。同一個顏色＝同一個角色——懂一邊就懂另一邊（正向遷移）。但也有不對齊的陷阱，要特別小心。
      </p>
      <div className="mt-3">
        <RoleLegend />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {tabs.map(([c, label]) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`py-2 rounded-xl text-sm font-bold tap-active ${cat === c ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-3">
        {list.map((it) => (
          <div key={it.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-3 space-y-2">
            <div className="flex items-center font-bold text-gray-900 dark:text-gray-50">
              {it.zh}
              <DuoStar k={`case:${it.id}`} className="ml-auto" />
            </div>
            <Zone lang="de">
              <div className="flex items-start gap-1">
                <SegLine segs={it.de} lang="de" />
                <SpeakButton text={deText(it.de)} lang="de" />
              </div>
              <div className="mt-1.5">
                <GermanHelp text={deText(it.de)} segs={it.de} />
              </div>
            </Zone>
            <Zone lang="ja">
              <div className="flex items-start gap-1">
                <SegLine segs={it.ja} lang="ja" />
                <SpeakButton text={jaText(it.ja)} lang="ja" />
              </div>
            </Zone>
            {it.note && <div className="text-sm text-gray-700 dark:text-gray-200">💡 {it.note}</div>}
          </div>
        ))}
      </div>
      <PracticeButton to={`/duo/session/${cat}`} label="🧠 開始練習（看了不算，要自己排出來／說出來）" />
    </div>
  );
}

// ── 🎭 借字雷達 ──────────────────────────────────────────────────────────────
function Radar() {
  return (
    <div className="pb-12">
      <Back />
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🎭 借字雷達：日文裡的德文</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        日文有很多從德文借來的片假名字，最容易「串台」（負向遷移）。⚠️ 是意思已經變了的假朋友；🔊 是意思一樣、但發音差很多的。
      </p>
      <div className="mt-3 space-y-2.5">
        {FALSE_FRIENDS.map((f) => (
          <div key={f.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-3">
            <div className="flex items-center text-xs font-bold text-gray-500 dark:text-gray-400">
              {f.kind === "shift" ? "⚠️ 意思變了" : "🔊 意思一樣、發音不同"}
              <DuoStar k={`ff:${f.id}`} className="ml-auto" />
            </div>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <Zone lang="de">
                <div className="flex items-center gap-1 font-bold text-lg">
                  {f.de} <SpeakButton text={f.de} lang="de" />
                </div>
                <div className="text-sm font-sans">{f.deMean}</div>
                <div className="mt-1">
                  <GermanHelp text={f.de} />
                </div>
              </Zone>
              <Zone lang="ja">
                <div className="flex items-center gap-1 font-bold text-lg">
                  {f.ja} <SpeakButton text={f.ja} lang="ja" />
                </div>
                <div className="text-sm font-sans">{f.jaMean}</div>
              </Zone>
            </div>
            <div className="mt-1.5 text-sm text-gray-700 dark:text-gray-200">{f.tip}</div>
          </div>
        ))}
      </div>
      <PracticeButton to="/duo/session/ff" label="🧠 防干擾測驗" />
    </div>
  );
}

// ── 🎚️ 敬語滑桿 ──────────────────────────────────────────────────────────────
function Polite() {
  const [polite, setPolite] = useState(false);
  return (
    <div className="pb-12">
      <Back />
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🎚️ 社交距離滑桿</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        德文和日文都要「看對象換說法」：朋友用 du／常體，長輩和陌生人用 Sie／です・ます。滑一下，兩種語言一起變。
      </p>
      <div className="sticky top-14 z-10 mt-3 bg-white/95 dark:bg-gray-900/95 backdrop-blur rounded-2xl border border-gray-200 dark:border-gray-700 p-3">
        <div className="flex justify-between text-sm font-bold">
          <span className={polite ? "text-gray-400" : "text-pink-600 dark:text-pink-300"}>👫 朋友</span>
          <span className={polite ? "text-indigo-600 dark:text-indigo-300" : "text-gray-400"}>陌生人／長輩 🙇</span>
        </div>
        <input type="range" min={0} max={1} step={1} value={polite ? 1 : 0} onChange={(e) => setPolite(e.target.value === "1")} className="w-full mt-1 accent-indigo-500" aria-label="社交距離" />
        <div className="text-xs text-center text-gray-500 dark:text-gray-400">{polite ? "德文 Sie（動詞跟 sie 一樣變化）⇄ 日文 です・ます（敬體）" : "德文 du（動詞 -st）⇄ 日文 普通形（常體）"}</div>
      </div>
      <div className="mt-3 space-y-2.5">
        {POLITE_ITEMS.map((p) => {
          const de = polite ? p.sie : p.du;
          const ja = polite ? p.polite : p.casual;
          return (
            <div key={p.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-3 space-y-2">
              <div className="flex items-center font-bold text-gray-900 dark:text-gray-50">
                {p.zh}
                <DuoStar k={`polite:${p.id}`} className="ml-auto" />
              </div>
              <Zone lang="de">
                <div className="flex flex-wrap items-center gap-1 text-lg">
                  {de} <SpeakButton text={de} lang="de" />
                  <SayCheck target={de} lang="de" compact />
                </div>
                <div className="mt-1">
                  <GermanHelp text={de} />
                </div>
              </Zone>
              <Zone lang="ja">
                <div className="flex flex-wrap items-center gap-1 text-lg">
                  <Furigana text={ja} /> <SpeakButton text={ja} lang="ja" />
                  <SayCheck target={ja} lang="ja" compact />
                </div>
              </Zone>
            </div>
          );
        })}
      </div>
      <PracticeButton to="/duo/session/polite" label="🧠 練習：看對象說出正確的說法" />
    </div>
  );
}

export default function DuoBrowsePage() {
  const { what } = useParams();
  return what === "radar" ? <Radar /> : what === "polite" ? <Polite /> : <Blocks />;
}
