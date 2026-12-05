import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDrillLevels } from "../data/drill";
import type { Lang } from "../lib/language";
import { isDue, loadDailyCount, loadDrill, today } from "../lib/drillProgress";

export default function DrillHero({ lang }: { lang: Lang }) {
  const navigate = useNavigate();
  const [stats] = useState(() => {
    const cards = loadDrill();
    const day = today();
    let due = 0;
    let total = 0;
    for (const lv of getDrillLevels(lang)) {
      for (const t of lv.topics) {
        for (const s of t.sentences) {
          total++;
          if (isDue(cards[s.id], day)) due++;
        }
      }
    }
    return { due, total, daily: loadDailyCount() };
  });

  return (
    <button
      onClick={() => navigate("/drill")}
      className="w-full mb-6 bg-gradient-to-br from-orange-500 via-pink-500 to-rose-500 text-white rounded-2xl p-5 text-left tap-active shadow-md"
    >
      <div className="flex items-center gap-4">
        <div className="text-5xl">🗣️</div>
        <div className="flex-1 min-w-0">
          <div className="text-xl font-bold">短句特訓</div>
          <div className="text-sm opacity-90 mt-0.5">看中文開口說・聽了跟著說・重組句子</div>
        </div>
        <svg className="w-6 h-6 opacity-70 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="bg-white/20 rounded-xl py-2">
          <div className="text-lg font-bold tabular-nums">{stats.daily}</div>
          <div className="text-[11px] opacity-90">今日已練</div>
        </div>
        <div className="bg-white/20 rounded-xl py-2">
          <div className="text-lg font-bold tabular-nums">{stats.due}</div>
          <div className="text-[11px] opacity-90">待複習</div>
        </div>
        <div className="bg-white/20 rounded-xl py-2">
          <div className="text-lg font-bold tabular-nums">{stats.total}</div>
          <div className="text-[11px] opacity-90">句子庫</div>
        </div>
      </div>
    </button>
  );
}
