import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import { findSpeaking } from "../data/goethe";
import type { SpeakingTask } from "../data/goethe/types";
import { recordAction } from "../lib/streak";

function gptPrompt(s: SpeakingTask): string {
  return [
    `請你扮演 ${s.gptRole}`,
    "",
    "規則：",
    `1. 全程用德文，程度控制在 ${s.level}，一次只說一兩句，等我回答。`,
    "2. 我的德文有錯時，先自然回應，再在句末用（括號＋繁體中文）簡短指出錯誤和正確說法。",
    "3. 我卡住超過一次時，給我一個提示句。",
    "4. 我輸入「Ende」時結束，用繁體中文依歌德口試標準（任務完成、發音語調、詞彙、文法）給我評語和建議分數。",
    "",
    "Los geht's! 請開始。",
  ].join("\n");
}

function CardDeck({ s }: { s: SpeakingTask }) {
  const cards = s.cards ?? [];
  const [order, setOrder] = useState(() => cards.map((_, i) => i).sort(() => Math.random() - 0.5));
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const c = cards[order[pos % order.length]];
  if (!c) return null;
  return (
    <div>
      <div className="bg-gradient-to-br from-rose-500 to-pink-600 text-white rounded-3xl p-6 text-center shadow-md min-h-[180px] flex flex-col justify-center">
        <div className="text-xs opacity-80">卡片 {pos + 1}</div>
        <div className={`mt-1 font-bold ${c.front.length <= 3 ? "text-6xl" : "text-xl"}`}>{c.front}</div>
        {c.sub && <div className="mt-2 text-3xl font-bold">{c.sub}</div>}
      </div>
      <p className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">先自己開口說，再看範例</p>
      {revealed ? (
        <div className="mt-3 space-y-2">
          {c.samples.map((x) => (
            <div key={x.de} className="flex items-start gap-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3">
              <div className="flex-1 min-w-0">
                <div className="text-base text-gray-900 dark:text-gray-50">{x.de}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{x.zh}</div>
              </div>
              <SpeakButton text={x.de} lang="de" keepShown />
            </div>
          ))}
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button onClick={() => setRevealed(true)} disabled={revealed} className="py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active disabled:opacity-40">
          👀 看範例
        </button>
        <button
          onClick={() => {
            if (pos + 1 >= order.length) setOrder((o) => [...o].sort(() => Math.random() - 0.5));
            setPos((p) => (p + 1) % order.length);
            setRevealed(false);
            if ((pos + 1) % 5 === 0) recordAction();
          }}
          className="py-3 rounded-xl font-bold bg-blue-500 text-white tap-active"
        >
          下一張 →
        </button>
      </div>
    </div>
  );
}

export default function GoetheSpeakingPage() {
  const { taskId = "" } = useParams<{ taskId: string }>();
  const s = findSpeaking(taskId);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [taskId]);

  if (!s) return <div className="text-center py-16 text-gray-400">找不到題目</div>;

  return (
    <div className="pb-12">
      <div className="text-xs font-bold text-blue-600 dark:text-blue-400">
        Goethe {s.level} · Sprechen Teil {s.teil}
      </div>
      <h2 className="mt-1 text-xl font-bold text-gray-900 dark:text-gray-50">{s.title}</h2>
      <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4">
        <p className="text-base font-semibold text-gray-900 dark:text-gray-50">{s.instruction}</p>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{s.task}</p>
      </div>

      {s.cards && (
        <div className="mt-4">
          <CardDeck s={s} />
        </div>
      )}

      {s.model && (
        <div className="mt-6">
          <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-2">範例</h3>
          <div className="space-y-2">
            {s.model.map((m, i) => (
              <div key={i} className="flex items-start gap-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3">
                {m.sp && <span className="text-xs font-bold text-gray-400 mt-1">{m.sp}</span>}
                <div className="flex-1 min-w-0">
                  <div className="text-base text-gray-900 dark:text-gray-50">{m.de}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{m.zh}</div>
                </div>
                <SpeakButton text={m.de} lang="de" />
              </div>
            ))}
          </div>
        </div>
      )}

      {s.redemittel && (
        <div className="mt-6">
          <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-2">常用句 Redemittel</h3>
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            {s.redemittel.map((r) => (
              <div key={r.de} className="flex items-center gap-2 px-4 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="text-base text-gray-900 dark:text-gray-50">{r.de}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{r.zh}</div>
                </div>
                <SpeakButton text={r.de} lang="de" />
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={async () => {
          await navigator.clipboard.writeText(gptPrompt(s));
          setCopied(true);
          recordAction();
        }}
        className="mt-6 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-white tap-active"
      >
        {copied ? "✅ 已複製！貼到 ChatGPT（建議用語音模式）" : "🤖 複製 ChatGPT 模擬口試指令"}
      </button>
    </div>
  );
}
