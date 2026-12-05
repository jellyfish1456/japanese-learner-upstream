import { useNavigate } from "react-router-dom";
import StreakBar from "../components/StreakBar";
import { GERMAN_GROUPS, GERMAN_LEVELS, type GermanSection } from "../data/germanSections";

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

export default function GermanHomePage() {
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
