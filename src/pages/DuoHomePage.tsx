import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DuoStar } from "../components/DuoParts";
import { DUO_STAR_EVENT, duoStats, keyLabel, loadAnchor, loadDuoStars, riskKeys, saveAnchor, type DuoLang } from "../lib/duoSrs";
import ScenesEntry from "../components/ScenesEntry";
import StarsEntry from "../components/StarsEntry";

/** 🇯🇵🇩🇪 雙語同步 — 對比階梯與抑制切換法 (Contrastive Laddering & Inhibitory Switching) */
export default function DuoHomePage() {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<DuoLang>(loadAnchor);
  const stats = duoStats();
  const risks = riskKeys();
  const [stars, setStars] = useState(() => [...loadDuoStars()]);
  useEffect(() => {
    const sync = () => setStars([...loadDuoStars()]);
    window.addEventListener(DUO_STAR_EVENT, sync);
    return () => window.removeEventListener(DUO_STAR_EVENT, sync);
  }, []);

  const mod = (emoji: string, title: string, desc: string, to: string, theory: string) => (
    <button key={to} onClick={() => navigate(to)} className="text-left bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-3.5 tap-active">
      <div className="text-2xl">{emoji}</div>
      <div className="mt-1 font-bold text-gray-900 dark:text-gray-50">{title}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{desc}</div>
      <div className="text-[10px] text-indigo-500 dark:text-indigo-300 mt-1">{theory}</div>
    </button>
  );

  return (
    <div className="pb-12">
      <div className="rounded-3xl p-5 text-white bg-gradient-to-br from-red-500 via-amber-500 to-slate-700">
        <div className="text-sm font-bold opacity-90">🗼 東京 ⇄ 🐻 柏林</div>
        <h2 className="mt-1 text-2xl font-bold">日德雙語同步</h2>
        <p className="mt-1 text-sm opacity-95">
          不是把兩種語言「分開背兩次」，而是拿它們互相對照（共通點加速、差異點強化記憶），再用快速切換訓練大腦「關掉另一個語言」。
        </p>
        <button onClick={() => navigate("/duo/session/daily")} className="mt-4 w-full py-3 rounded-xl font-bold bg-white text-gray-900 tap-active">
          📅 今日混合複習{stats.due > 0 ? `（${stats.due} 題到期）` : ""}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2 text-center">
        {[
          [stats.due, "今日到期", "text-blue-600 dark:text-blue-400"],
          [stats.mastered, "已精熟", "text-emerald-600 dark:text-emerald-400"],
          [stats.risk, "⚠️ 錯覺點", "text-red-600 dark:text-red-400"],
          [stats.locked, "🔒 待解鎖", "text-gray-500 dark:text-gray-400"],
        ].map(([n, label, cls]) => (
          <div key={label as string} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 py-2.5">
            <div className={`text-2xl font-bold tabular-nums ${cls}`}>{n}</div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{label}</div>
          </div>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-gray-400 text-center">
        已學 {stats.seen} / {stats.total} 個練習點・「已精熟」要隔天以上答對 3 次
      </p>

      {risks.length > 0 && (
        <details className="mt-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-3 text-sm">
          <summary className="cursor-pointer font-bold text-red-700 dark:text-red-300">⚠️ 你的錯覺點（{risks.length}）：很有把握卻答錯的地方</summary>
          <ul className="mt-1.5 ml-4 list-disc text-gray-700 dark:text-gray-200 space-y-0.5">
            {risks.map((k) => (
              <li key={k}>{keyLabel(k)}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">這些會優先出現在今日複習裡。</p>
        </details>
      )}

      <div className="mt-3">
        <ScenesEntry show="both" />
        <StarsEntry />
      </div>

      <div className="mt-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-3.5">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <div className="font-bold text-gray-900 dark:text-gray-50">⭐ 星號複習 {stars.length}</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{stars.length ? "你加星號的練習集中在這裡" : "每一題右上角都有 ☆，按一下就會收進這裡"}</p>
          </div>
          {stars.length > 0 && (
            <button onClick={() => navigate("/duo/session/star")} className="px-3 py-1.5 rounded-full text-sm font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white tap-active">
              🧠 複習
            </button>
          )}
        </div>
        {stars.length > 0 && (
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-amber-700 dark:text-amber-300 font-bold">看清單</summary>
            <ul className="mt-1 divide-y divide-amber-100 dark:divide-amber-900/40">
              {stars.map((k) => (
                <li key={k} className="flex items-center gap-2 py-1 text-gray-700 dark:text-gray-200">
                  <span className="flex-1 min-w-0">{keyLabel(k)}</span>
                  <DuoStar k={k} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <h3 className="mt-5 mb-2 font-bold text-gray-900 dark:text-gray-50">練習模組</h3>
      <div className="grid grid-cols-2 gap-2.5">
        {mod("⚡", "東京／柏林 切換衝刺", "限時說出來，城市隨機切換", "/duo/sprint", "抑制控制模型 Green 1998")}
        {mod("🧱", "格位 ↔ 助詞 積木", "同一句用德日各排一次，同色＝同角色", "/duo/learn/blocks", "對比分析・正向遷移")}
        {mod("🪤", "陷阱題", "helfen + Dativ 但「助ける」用 を…", "/duo/session/trap", "對抗測驗・預測誤差")}
        {mod("⏩", "動詞放句尾", "weil／dass 子句 ↔ 日文 SOV", "/duo/session/verb", "語法互通・正向遷移")}
        {mod("🎭", "借字雷達", "アルバイト ≠ Arbeit、カルテ ≠ Karte", "/duo/learn/radar", "負向遷移防護")}
        {mod("🎚️", "社交距離滑桿", "du／Sie ⇄ 常體／敬體 一起變", "/duo/learn/polite", "語用・禮貌層級")}
        {mod("🔤", "雙語單字", "先學一種，48 小時後解鎖另一種", "/duo/session/word", "錯峰交錯・階梯學習")}
        {mod("🧠", "全部打散複習", "不告訴你考哪一課", "/duo/session/daily", "良性困難 Bjork・交錯練習")}
      </div>

      <div className="mt-5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 text-sm text-gray-700 dark:text-gray-200">
        <div className="font-bold text-gray-900 dark:text-gray-50">🪜 先用哪個語言打底？</div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">新單字先在這個語言出現，48 小時後才解鎖另一個語言，避免兩邊一起「冷啟動」打架。</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["ja", "de"] as DuoLang[]).map((l) => (
            <button
              key={l}
              onClick={() => {
                saveAnchor(l);
                setAnchor(l);
              }}
              className={`py-2 rounded-xl font-bold border tap-active ${anchor === l ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-200" : "border-gray-200 dark:border-gray-700"}`}
            >
              {l === "ja" ? "🗼 日文（已有 N4 基礎）" : "🐻 德文"}
            </button>
          ))}
        </div>
      </div>

      <details className="mt-3 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 text-sm text-gray-700 dark:text-gray-200">
        <summary className="cursor-pointer font-bold text-gray-900 dark:text-gray-50">📖 為什麼這樣設計？（語言學根據）</summary>
        <ul className="mt-2 space-y-2">
          <li>
            <b>抑制控制（Green 1998）</b>：多語者腦中所有語言同時啟動，說德文時要主動「壓住」日文。快速切換練習就是在訓練這個「判別器」。→ ⚡ 切換衝刺
          </li>
          <li>
            <b>對比分析</b>：把兩種語言的規則並排，共通點（Dativ ≈ に、Akkusativ ≈ を、動詞放句尾）加速學習，差異點強化記憶邊界。→ 🧱 同色積木、⏩ 動詞句尾
          </li>
          <li>
            <b>負向遷移／語際干擾</b>：日文有很多德文借字（アルバイト、カルテ、ゲレンデ），意思或發音不同，最容易串台。→ 🎭 借字雷達
          </li>
          <li>
            <b>語用層級</b>：du／Sie 和 常體／敬體 都是「看對象換說法」，一起練可以互相強化。→ 🎚️ 社交距離滑桿
          </li>
          <li>
            <b>階梯學習（L2 → L3）</b>：直接用一個外語去想另一個外語，不經過中文。→ 🪜 直連模式
          </li>
          <li>
            <b>打破流暢性錯覺</b>：看得懂 ≠ 說得出來。所以這裡：① 提示會隨熟練度消失（同色積木 → 無色 → 自己打／說）；② 當天答對不算，隔天答對才升級；③ 先選「有把握／用猜的」——有把握卻答錯會標成錯覺點、用猜的答對不加分；④ 題目打散，不告訴你考哪一課。
          </li>
          <li>
            <b>情境隔離</b>：日文永遠是暖色「東京」面板＋明體，德文是冷色「柏林」面板＋黑體，幫大腦建立邊界。平常也建議固定時段，例如早上日文、晚上德文。
          </li>
        </ul>
      </details>
    </div>
  );
}
