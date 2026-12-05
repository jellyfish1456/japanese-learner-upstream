import { useEffect, useState } from "react";
import SpeakButton from "../components/SpeakButton";
import { TRAVEL, TRAVEL_GROUPS, type TravelRegion } from "../data/germanTravel";

export default function GermanTravelPage() {
  const [group, setGroup] = useState<TravelRegion["group"] | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const shown = TRAVEL.filter((r) => !group || r.group === group);
  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🗺️ 德語圈旅遊</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">德國 16 個邦＋奧地利、瑞士：景點・美食・最佳季節・一句實用德文</p>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {[{ id: null, label: "全部" }, ...TRAVEL_GROUPS].map((g) => (
          <button
            key={g.id ?? "all"}
            onClick={() => setGroup(g.id)}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${group === g.id ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"}`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {shown.map((r) => {
          const isOpen = open === r.id;
          return (
            <div key={r.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <button onClick={() => setOpen(isOpen ? null : r.id)} className="w-full px-4 py-3.5 flex items-center gap-3 text-left tap-active">
                <span className="text-3xl">{r.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-gray-900 dark:text-gray-50">
                    {r.name} <span className="text-sm font-normal text-gray-400">{r.de}</span>
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 truncate">{r.sights.slice(0, 2).join("・")}</div>
                </div>
                <span className={`text-gray-400 transition-transform ${isOpen ? "rotate-90" : ""}`}>›</span>
              </button>
              {isOpen && (
                <div className="px-4 pb-4 space-y-3 text-sm">
                  <div className="text-gray-500 dark:text-gray-400">首府：{r.capital}・最佳季節：{r.season}</div>
                  <div>
                    <div className="font-semibold text-gray-700 dark:text-gray-200 mb-1">📍 景點</div>
                    <ul className="space-y-0.5 text-gray-700 dark:text-gray-300">
                      {r.sights.map((s) => (
                        <li key={s}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-700 dark:text-gray-200 mb-1">🍽️ 美食</div>
                    <ul className="space-y-0.5 text-gray-700 dark:text-gray-300">
                      {r.food.map((s) => (
                        <li key={s}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-base font-semibold text-gray-900 dark:text-gray-50">{r.phrase.de}</div>
                      <div className="text-gray-500 dark:text-gray-400">{r.phrase.zh}</div>
                    </div>
                    <SpeakButton text={r.phrase.de} lang="de" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
