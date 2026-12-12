import { useState } from "react";
import { dayKey, loadDaily, loadGoal, saveGoal, speakingStreak, speakingWeek } from "../lib/speakingCoach";

/** 🔥 daily speaking goal (sentences said to the AI), streak and this week. */
export default function SpeakingGoal({ compact, bump = 0 }: { compact?: boolean; bump?: number }) {
  const [goal, setGoal] = useState(loadGoal);
  void bump; // re-render trigger from the parent after each sentence
  const daily = loadDaily();
  const today = daily[dayKey()] ?? 0;
  const streak = speakingStreak(daily);
  const pct = Math.min(100, Math.round((today / goal) * 100));

  if (compact)
    return (
      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span>
          今日 <b className="text-gray-800 dark:text-gray-100">{today}</b>/{goal} 句
        </span>
        <div className="w-20 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-orange-400 to-pink-500" style={{ width: `${pct}%` }} />
        </div>
        {today >= goal && <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓ 達標</span>}
        {streak > 0 && <span>🔥 {streak} 天</span>}
      </div>
    );

  return (
    <div className="mt-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center gap-3">
        <div className="text-3xl">{today >= goal ? "🏆" : "🔥"}</div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-gray-900 dark:text-gray-50">
            今日口說 {today} / {goal} 句{today >= goal && <span className="ml-1 text-emerald-600 dark:text-emerald-400">✓ 達標！</span>}
          </div>
          <div className="mt-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-orange-400 to-pink-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-orange-500 tabular-nums">{streak}</div>
          <div className="text-[11px] text-gray-400">連續天數</div>
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between gap-1">
        {speakingWeek(daily).map((d) => (
          <div key={d.key} className="flex-1 flex flex-col items-center gap-0.5">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ${d.count >= goal ? "bg-gradient-to-br from-orange-400 to-pink-500 text-white" : d.count > 0 ? "bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300" : "bg-gray-100 dark:bg-gray-700 text-gray-400"} ${d.today ? "ring-2 ring-blue-400" : ""}`}
            >
              {d.count || ""}
            </div>
            <span className="text-[10px] text-gray-400">{d.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
        每日目標
        {[5, 10, 20, 30].map((n) => (
          <button
            key={n}
            onClick={() => {
              saveGoal(n);
              setGoal(n);
            }}
            className={`px-2 py-0.5 rounded-full font-bold tap-active ${goal === n ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700"}`}
          >
            {n}
          </button>
        ))}
        句・跟 AI 說一句算一句
      </div>
    </div>
  );
}
