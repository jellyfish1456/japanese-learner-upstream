import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import GrammarTableView from "../components/GrammarTableView";
import { GRAMMAR_TABLES, TABLE_CATEGORIES, type TableCategory } from "../data/germanTables";

const LEVELS = ["A1", "A2", "B1"] as const;

export default function GermanTablesPage() {
  const [params, setParams] = useSearchParams();
  const cat = (params.get("cat") as TableCategory | null) ?? null;
  const [level, setLevel] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [cat]);

  const shown = GRAMMAR_TABLES.filter((t) => (!cat || t.category === cat) && (!level || t.level === level));
  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-sm whitespace-nowrap tap-active ${active ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"}`;

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">📊 德文文法表格</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
        {GRAMMAR_TABLES.length} 張變化表。按「🙈 遮住背」把表格蓋起來自我測驗。
      </p>
      <div className="mt-3 flex gap-2 text-xs">
        <span className="text-blue-600 dark:text-blue-400 font-bold">陽性 m</span>
        <span className="text-rose-600 dark:text-rose-400 font-bold">陰性 f</span>
        <span className="text-emerald-600 dark:text-emerald-400 font-bold">中性 n</span>
        <span className="text-amber-600 dark:text-amber-400 font-bold">複數 pl</span>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setParams({}, { replace: true })} className={chip(!cat)}>
          全部
        </button>
        {TABLE_CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => setParams({ cat: c.id }, { replace: true })} className={chip(cat === c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {[null, ...LEVELS].map((l) => (
          <button key={l ?? "all"} onClick={() => setLevel(l)} className={chip(level === l)}>
            {l ?? "全部級數"}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-4">
        {shown.map((t) => (
          <GrammarTableView key={t.id} t={t} />
        ))}
      </div>
    </div>
  );
}
