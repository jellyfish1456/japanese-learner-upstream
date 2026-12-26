import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StreakBar from "../components/StreakBar";
import { EXAMS } from "../data/goethe";
import { loadScores } from "../lib/goetheProgress";
import { GERMAN_GROUPS, GERMAN_LEVELS, type GermanSection } from "../data/germanSections";
import HideLangCard from "../components/HideLangToggle";
import GymEntry from "../components/GymEntry";
import ScenesEntry from "../components/ScenesEntry";
import StarsEntry from "../components/StarsEntry";

function SoonBadge() {
  return (
    <span className="inline-block whitespace-nowrap text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/25 align-middle">準備中</span>
  );
}

function Chevron() {
  return (
    <svg className="w-5 h-5 ml-auto opacity-60 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

function SectionBlock({ s }: { s: GermanSection }) {
  const navigate = useNavigate();

  if (s.byLevel) {
    return (
      <div>
        <div className="flex items-baseline gap-2 mb-2">
          <span className="font-semibold text-gray-900 dark:text-gray-50">{s.emoji} {s.title}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{s.desc}</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {GERMAN_LEVELS.map((l) => (
            <button
              key={l.level}
              onClick={() => navigate(`/de/${s.id}/${l.level.toLowerCase()}`)}
              className={`${l.color} text-white rounded-2xl p-4 text-center transition-colors tap-active shadow-sm`}
            >
              <div className="text-3xl mb-2">{l.emoji}</div>
              <div className="text-lg font-bold">{l.level}</div>
              {!s.ready && <div className="text-xs opacity-80 mt-0.5">準備中</div>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => navigate(s.route ?? `/de/${s.id}`)}
      className={`w-full bg-gradient-to-r ${s.gradient} text-white rounded-2xl p-5 flex items-center gap-4 transition-opacity hover:opacity-95 tap-active shadow-sm`}
    >
      <div className="text-4xl">{s.emoji}</div>
      <div className="text-left min-w-0">
        <div className="text-lg font-bold">
          {s.title} {!s.route && <SoonBadge />}
        </div>
        <div className="text-xs opacity-80 mt-0.5">{s.desc}</div>
      </div>
      <Chevron />
    </button>
  );
}

function ExamBlock() {
  const navigate = useNavigate();
  const [scores] = useState(() => loadScores());
  return (
    <div className="mt-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="text-lg font-bold text-gray-900 dark:text-gray-50">📝 歌德檢定訓練</div>
      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">🎧 聽・📖 讀・✍️ 寫・🗣️ 說，依 Goethe-Zertifikat 真實題型</div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {EXAMS.map((e) => {
          const passed = e.teile.filter((t) => (scores[t.id] ?? 0) >= 60).length;
          return (
            <button
              key={e.level}
              onClick={() => navigate(`/de/goethe?level=${e.level}`)}
              className="bg-gradient-to-br from-rose-500 to-pink-600 text-white rounded-2xl py-3 text-center tap-active shadow-sm"
            >
              <div className="text-xl font-bold">{e.level}</div>
              <div className="text-[11px] opacity-90 mt-0.5 tabular-nums">
                及格 {passed}/{e.teile.length} Teil
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function GermanHomePage() {
  const navigate = useNavigate();
  return (
    <div className="pb-8">
      <StreakBar />

      <div className="bg-gradient-to-r from-amber-50 to-red-50 dark:from-amber-900/20 dark:to-red-900/20 rounded-2xl border border-amber-200 dark:border-amber-800 p-4 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">💡</span>
          <span className="text-sm font-bold text-amber-700 dark:text-amber-300">建議學習順序</span>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
          每天先做上面的「短句特訓」10 句，再背單字、看一課文法。所有例句、對話和口說句都會自動進入短句特訓。
        </p>
      </div>

      <HideLangCard lang="de" />

      <GymEntry lang="de" />

      <ExamBlock />

      <div className="mt-4">
        <ScenesEntry show="de" />
            <StarsEntry lang="de" />
      </div>

      <div className="mt-4">
      <button
        onClick={() => navigate("/notes?lang=de")}
        className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 flex items-center gap-3 tap-active shadow-sm"
      >
        <span className="text-3xl">📒</span>
        <span className="text-left flex-1 min-w-0">
          <span className="block font-bold text-gray-900 dark:text-gray-50">我的筆記</span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">手寫筆記整理成一條一條，可聽、可複製、可特訓</span>
        </span>
        <span className="text-gray-400">›</span>
      </button>
      </div>

      {GERMAN_GROUPS.map((g) => (
        <div key={g.title} className="mt-8">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">{g.title}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{g.subtitle}</p>
          </div>
          <div className="space-y-4">
            {g.sections.map((s) => (
              <SectionBlock key={s.id} s={s} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
