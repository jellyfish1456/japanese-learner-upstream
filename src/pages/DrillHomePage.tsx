import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDrillLevels, TOPIC_GROUPS, topicGroup, topicNumber, type TopicGroup } from "../data/drill";
import { getReadState } from "../lib/lastRead";
import { LANG_META, useLanguage } from "../lib/language";
import { MASTERED_BOX, isDue, loadDailyCount, loadDrill, loadDrillMode, saveDrillMode, today, type DrillMode } from "../lib/drillProgress";
import { canRecognize } from "../lib/speech";

const MODES: { id: DrillMode; emoji: string; label: string; sub: string }[] = [
  { id: "speak", emoji: "🗣️", label: "看中文說出來", sub: "最練口說" },
  { id: "listen", emoji: "🎧", label: "聽了跟著說", sub: "練發音語調" },
  { id: "order", emoji: "🧩", label: "重組句子", sub: "練語序" },
];

const LEVEL_KEY = "jp-learner:drill-level-";

function loadLevel(lang: string, fallback: string): string {
  try {
    return localStorage.getItem(LEVEL_KEY + lang) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function DrillHomePage() {
  const navigate = useNavigate();
  const lang = useLanguage();
  const levels = getDrillLevels(lang);
  const [levelPick, setLevelPick] = useState(() => loadLevel(lang, levels[0]?.level ?? ""));
  const [mode, setMode] = useState<DrillMode>(() => loadDrillMode());
  const [showAll, setShowAll] = useState(false);
  const [group, setGroup] = useState<TopicGroup | null>(null);
  const [cards] = useState(() => loadDrill());
  const [day] = useState(() => today());
  const [dailyCount] = useState(() => loadDailyCount());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const level = levels.find((l) => l.level === levelPick) ?? levels[0];
  if (!level) return null;

  const all = level.topics.flatMap((t) => t.sentences);
  const learned = all.filter((s) => cards[s.id]).length;
  const mastered = all.filter((s) => (cards[s.id]?.box ?? 0) >= MASTERED_BOX).length;
  const due = all.filter((s) => isDue(cards[s.id], day)).length;
  const groups = TOPIC_GROUPS.map((g) => ({ ...g, count: level.topics.filter((t) => topicGroup(t.id) === g.id).length })).filter((g) => g.count > 0);
  const activeGroup = groups.some((g) => g.id === group) ? group : null;
  const groupTopics = activeGroup ? level.topics.filter((t) => topicGroup(t.id) === activeGroup) : level.topics;
  const visibleTopics = showAll ? groupTopics : groupTopics.slice(0, 15);

  const lastTopic = level.topics.find((t) => t.id === getReadState(`drill-${lang}-${level.level}`).last);
  // the number stays visible when a long title is cut off
  const numbered = (t: { id: string; title: string }) => (
    <span className="flex gap-1.5">
      <span className="truncate">{t.title}</span>
      <span className="flex-shrink-0 text-orange-500 tabular-nums">{topicNumber(level, t.id)}</span>
    </span>
  );

  const pickLevel = (l: string) => {
    setLevelPick(l);
    setShowAll(false);
    setGroup(null);
    try {
      localStorage.setItem(LEVEL_KEY + lang, l);
    } catch { /* ignore */ }
  };

  const pickMode = (m: DrillMode) => {
    setMode(m);
    saveDrillMode(m);
  };

  const start = (topic?: string, g?: TopicGroup) => {
    const q = new URLSearchParams({ lang, level: level.level, mode });
    if (topic) q.set("topic", topic);
    if (g) q.set("group", g);
    navigate(`/drill/session?${q.toString()}`);
  };

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
        🗣️ 短句特訓 <span className="text-base font-medium text-gray-400">{LANG_META[lang].flag} {LANG_META[lang].label}</span>
      </h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">每天 10 句，開口說出來，系統依記憶曲線安排複習</p>

      {/* Level tabs */}
      <div className="mt-5 grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {levels.map((l) => (
          <button
            key={l.level}
            onClick={() => pickLevel(l.level)}
            className={`py-2 rounded-xl text-base font-bold transition-all tap-active ${
              l.level === level.level
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {l.level}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-4 gap-2 text-center">
        {[
          ["今日已練", dailyCount, "text-blue-600 dark:text-blue-400"],
          ["待複習", due, "text-orange-500"],
          ["已學", learned, "text-gray-900 dark:text-gray-50"],
          ["已掌握", mastered, "text-emerald-600 dark:text-emerald-400"],
        ].map(([label, n, color]) => (
          <div key={label as string} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 py-2.5">
            <div className={`text-xl font-bold tabular-nums ${color}`}>{n}</div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{label}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div className="h-full bg-emerald-500" style={{ width: `${(mastered / Math.max(all.length, 1)) * 100}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-gray-400 text-right">{level.level} 共 {all.length} 句</p>

      {/* Mode */}
      <h3 className="mt-5 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">練習方式</h3>
      <div className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => pickMode(m.id)}
            className={`rounded-xl px-2 py-3 text-center transition-colors tap-active ${
              mode === m.id
                ? "bg-blue-500 text-white"
                : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
            }`}
          >
            <div className="text-2xl">{m.emoji}</div>
            <div className="text-sm font-bold mt-1">{m.label}</div>
            <div className="text-[11px] opacity-75">{m.sub}</div>
          </button>
        ))}
      </div>
      {!canRecognize() && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
          這個瀏覽器不支援語音辨識，可以照樣開口說，再自己對答案。（建議用 Chrome 或 iPhone Safari）
        </p>
      )}

      {/* Start */}
      <button
        onClick={() => start()}
        className="mt-5 w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-2xl p-5 flex items-center gap-4 tap-active shadow-sm"
      >
        <div className="text-4xl">▶️</div>
        <div className="text-left">
          <div className="text-lg font-bold">開始今日 10 句</div>
          <div className="text-xs opacity-90 mt-0.5">
            {due > 0 ? `先複習 ${Math.min(due, 10)} 句，再學新句` : "學新句子"}
          </div>
        </div>
      </button>

      {/* Topics */}
      <h3 className="mt-7 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">依主題練習</h3>
      <div className="-mx-1 px-1 mb-3 flex gap-2 overflow-x-auto pb-1">
        {[{ id: null, label: "全部", count: level.topics.length }, ...groups].map((g) => (
          <button
            key={g.id ?? "all"}
            onClick={() => {
              setGroup(g.id);
              setShowAll(false);
            }}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap tap-active ${
              activeGroup === g.id ? "bg-blue-500 text-white" : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
            }`}
          >
            {g.label} <span className="opacity-70 tabular-nums">{g.count}</span>
          </button>
        ))}
      </div>
      {activeGroup && (
        <button
          onClick={() => start(undefined, activeGroup)}
          className="mb-3 w-full py-3 rounded-xl font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 tap-active"
        >
          ▶️ 只練「{groups.find((g) => g.id === activeGroup)?.label}」10 句
        </button>
      )}
      {lastTopic && (
        <button
          onClick={() => start(lastTopic.id)}
          className="mb-2 w-full rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-300 dark:border-orange-700 px-4 py-3 flex items-center gap-3 text-left tap-active"
        >
          <span className="text-2xl w-8 text-center">📍</span>
          <span className="flex-1 min-w-0">
            <span className="block text-xs text-orange-600 dark:text-orange-400">
              上次練到（{lastTopic.sentences.filter((s) => cards[s.id]).length}/{lastTopic.sentences.length} 句）
            </span>
            <span className="block font-bold text-gray-900 dark:text-gray-50">{numbered(lastTopic)}</span>
          </span>
          <span className="text-sm font-bold text-orange-600 dark:text-orange-400">繼續 ›</span>
        </button>
      )}
      <div className="space-y-2">
        {visibleTopics.map((t) => {
          const n = t.sentences.length;
          const l = t.sentences.filter((s) => cards[s.id]).length;
          const m = t.sentences.filter((s) => (cards[s.id]?.box ?? 0) >= MASTERED_BOX).length;
          return (
            <button
              key={t.id}
              onClick={() => start(t.id)}
              className="w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center gap-3 text-left tap-active"
            >
              <span className="text-2xl w-8 text-center">{t.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-gray-900 dark:text-gray-50">{numbered(t)}</div>
                <div className="mt-1 h-1 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden flex">
                  <div className="h-full bg-emerald-500" style={{ width: `${(m / n) * 100}%` }} />
                  <div className="h-full bg-blue-300 dark:bg-blue-700" style={{ width: `${((l - m) / n) * 100}%` }} />
                </div>
              </div>
              <span className="text-xs text-gray-400 tabular-nums flex-shrink-0">{l}/{n}</span>
            </button>
          );
        })}
      </div>
      {!showAll && groupTopics.length > visibleTopics.length && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-3 w-full py-2.5 text-sm text-blue-600 dark:text-blue-400 tap-active"
        >
          顯示全部 {groupTopics.length} 個主題 ▾
        </button>
      )}
    </div>
  );
}
