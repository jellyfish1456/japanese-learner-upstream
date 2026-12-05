import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { EXAMS } from "../data/goethe";
import type { ExamModule } from "../data/goethe/types";
import { loadScores } from "../lib/goetheProgress";

const MODULE_STYLE: Record<ExamModule, { emoji: string; color: string }> = {
  hoeren: { emoji: "🎧", color: "from-cyan-500 to-blue-500" },
  lesen: { emoji: "📖", color: "from-amber-500 to-orange-500" },
  schreiben: { emoji: "✍️", color: "from-emerald-500 to-teal-500" },
  sprechen: { emoji: "🗣️", color: "from-rose-500 to-pink-500" },
};

export default function GermanGoethePage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const level = (params.get("level") ?? "A1").toUpperCase();
  const exam = EXAMS.find((e) => e.level === level) ?? EXAMS[0];
  const [scores] = useState(() => loadScores());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [level]);

  const row = "w-full flex items-center gap-3 px-4 py-3 text-left tap-active";
  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">📝 歌德檢定訓練</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">依照 Goethe-Zertifikat 真實題型：每科每個 Teil 都能單獨練或整科模擬</p>

      <div className="mt-4 grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {["A1", "A2", "B1"].map((l) => {
          const ok = EXAMS.some((e) => e.level === l);
          return (
            <button
              key={l}
              disabled={!ok}
              onClick={() => setParams({ level: l }, { replace: true })}
              className={`py-2 rounded-xl text-base font-bold tap-active disabled:opacity-40 ${
                l === exam.level ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"
              }`}
            >
              {l}
            </button>
          );
        })}
      </div>

      <div className="mt-4 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-2xl p-4">
        <div className="font-bold">{exam.name}</div>
        <div className="text-sm opacity-90 mt-1">{exam.pass}</div>
        <div className="text-[11px] opacity-75 mt-1">題目為本站依官方題型自編的練習題，考試細節以歌德學院公告為準</div>
      </div>

      {exam.modules.map((m) => {
        const st = MODULE_STYLE[m.id];
        const teile = exam.teile.filter((t) => t.module === m.id);
        return (
          <div key={m.id} className="mt-6">
            <div className={`bg-gradient-to-r ${st.color} text-white rounded-t-2xl px-4 py-3 flex items-center gap-3`}>
              <span className="text-3xl">{st.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-lg font-bold">
                  {m.name} <span className="text-sm font-normal opacity-90">{m.zh}・{m.time}</span>
                </div>
                <div className="text-xs opacity-90">{m.desc}</div>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-b-2xl border border-t-0 border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
              {teile.map((t) => {
                const sc = scores[t.id];
                return (
                  <button key={t.id} onClick={() => navigate(`/de/goethe/run?level=${exam.level}&module=${m.id}&teil=${t.teil}`)} className={row}>
                    <span className="text-sm font-bold text-gray-400 w-12 flex-shrink-0">Teil {t.teil}</span>
                    <span className="flex-1 min-w-0 text-sm text-gray-800 dark:text-gray-200">{t.task}</span>
                    {sc !== undefined && (
                      <span className={`text-xs font-bold tabular-nums ${sc >= 60 ? "text-emerald-600 dark:text-emerald-400" : "text-orange-500"}`}>{sc}</span>
                    )}
                  </button>
                );
              })}
              {teile.length > 0 && (
                <button
                  onClick={() => navigate(`/de/goethe/run?level=${exam.level}&module=${m.id}`)}
                  className="w-full px-4 py-3 text-center text-sm font-bold text-blue-600 dark:text-blue-400 tap-active"
                >
                  ▶️ 整科模擬（{teile.length} 個 Teil 連續作答，算分數）
                </button>
              )}
              {m.id === "schreiben" &&
                exam.writing.map((w) => (
                  <button key={w.id} onClick={() => navigate(`/de/goethe/write/${w.id}`)} className={row}>
                    <span className="text-sm font-bold text-gray-400 w-12 flex-shrink-0">Teil {w.teil}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm text-gray-800 dark:text-gray-200">{w.task}</span>
                      <span className="block text-xs text-gray-400 truncate">{w.situationZh}</span>
                    </span>
                  </button>
                ))}
              {m.id === "sprechen" &&
                exam.speaking.map((s) => (
                  <button key={s.id} onClick={() => navigate(`/de/goethe/speak/${s.id}`)} className={row}>
                    <span className="text-sm font-bold text-gray-400 w-12 flex-shrink-0">Teil {s.teil}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-gray-800 dark:text-gray-200">{s.title}</span>
                      <span className="block text-xs text-gray-400 truncate">{s.task}</span>
                    </span>
                  </button>
                ))}
            </div>
          </div>
        );
      })}

      <button
        onClick={() => navigate(`/drill/session?lang=de&level=${exam.level}&topic=gt-${exam.level.toLowerCase()}&mode=speak`)}
        className="mt-6 w-full py-3 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active"
      >
        🗣️ 用短句特訓練口試必備句
      </button>
    </div>
  );
}
