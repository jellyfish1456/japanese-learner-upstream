import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import { ARTICLE_STYLE, genderHint, genderNouns, GERMAN_VOCAB_LEVELS, type Article, type GermanWord } from "../data/germanVocab";
import { speak } from "../lib/speech";
import { recordAction } from "../lib/streak";

const ROUND = 20;
const ARTICLES: Article[] = ["der", "die", "das"];
const MISS_KEY = "jp-learner:de-gender-miss";
type Noun = GermanWord & { article: Article };

function loadMisses(): string[] {
  try {
    return JSON.parse(localStorage.getItem(MISS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveMisses(ids: string[]) {
  try {
    localStorage.setItem(MISS_KEY, JSON.stringify(ids));
  } catch { /* ignore */ }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Previously-missed nouns come first, then random ones. */
function buildRound(level: string | null, onlyMisses: boolean): Noun[] {
  const pool = genderNouns(level ?? undefined);
  const misses = new Set(loadMisses());
  const missed = shuffle(pool.filter((n) => misses.has(n.id)));
  if (onlyMisses) return missed.slice(0, ROUND);
  const rest = shuffle(pool.filter((n) => !misses.has(n.id)));
  return [...missed.slice(0, Math.floor(ROUND / 2)), ...rest].slice(0, ROUND);
}

function Quiz({ level, onlyMisses, onExit }: { level: string | null; onlyMisses: boolean; onExit: () => void }) {
  const [round, setRound] = useState(() => buildRound(level, onlyMisses));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<Article | null>(null);
  const [wrong, setWrong] = useState<Noun[]>([]);
  const recorded = useRef(false);
  const done = idx >= round.length;

  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true;
      recordAction();
    }
  }, [done]);

  if (round.length === 0) {
    return (
      <div className="text-center pt-10 text-gray-500 dark:text-gray-400">
        <div className="text-5xl mb-3">✨</div>
        <p>錯題清單是空的！</p>
        <button onClick={onExit} className="mt-6 px-6 py-3 rounded-xl font-bold bg-blue-500 text-white tap-active">返回</button>
      </div>
    );
  }

  const answer = (a: Article) => {
    if (picked) return;
    const n = round[idx];
    setPicked(a);
    speak(`${n.article} ${n.word}`, "de");
    const misses = new Set(loadMisses());
    if (a === n.article) misses.delete(n.id);
    else {
      misses.add(n.id);
      setWrong((w) => [...w, n]);
    }
    saveMisses([...misses]);
  };

  const next = () => {
    setPicked(null);
    setIdx((i) => i + 1);
  };

  if (done) {
    const correct = round.length - wrong.length;
    return (
      <div className="text-center pt-6">
        <div className="text-6xl">{correct === round.length ? "🏆" : correct >= round.length * 0.7 ? "🎉" : "💪"}</div>
        <h2 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">
          {correct} / {round.length} 答對
        </h2>
        {wrong.length > 0 && (
          <div className="mt-6 text-left bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
            <div className="px-4 py-2 text-sm font-semibold text-gray-500 dark:text-gray-400">答錯的名詞（已加入錯題清單）</div>
            {wrong.map((n) => (
              <div key={n.id} className="px-4 py-2.5 flex items-center gap-2">
                <span className="font-semibold">
                  <span className={ARTICLE_STYLE[n.article].text}>{n.article}</span> <span className="text-gray-900 dark:text-gray-50">{n.word}</span>
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400 truncate">{n.zh}</span>
                <SpeakButton text={`${n.article} ${n.word}`} lang="de" className="ml-auto" />
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onExit} className="py-3 rounded-xl font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 tap-active">
            返回
          </button>
          <button
            onClick={() => {
              setRound(buildRound(level, onlyMisses));
              setIdx(0);
              setWrong([]);
              recorded.current = false;
            }}
            className="py-3 rounded-xl font-bold bg-blue-500 hover:bg-blue-600 text-white tap-active"
          >
            再來一回
          </button>
        </div>
      </div>
    );
  }

  const n = round[idx];
  const hint = genderHint(n);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={onExit} className="text-sm text-gray-500 dark:text-gray-400">✕ 結束</button>
        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{idx + 1} / {round.length}</span>
      </div>
      <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mb-4">
        <div className="h-full bg-sky-500 transition-all" style={{ width: `${(idx / round.length) * 100}%` }} />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 text-center min-h-[200px] flex flex-col justify-center">
        <div className="text-4xl font-bold text-gray-900 dark:text-gray-50">
          {picked ? <span className={ARTICLE_STYLE[n.article].text}>{n.article} </span> : <span className="text-gray-300 dark:text-gray-600">___ </span>}
          {n.word}
        </div>
        <div className="mt-2 text-lg text-gray-500 dark:text-gray-400">{n.zh}</div>
        {picked && n.plural && <div className="mt-1 text-sm text-gray-400 dark:text-gray-500">複數：die {n.plural}</div>}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {ARTICLES.map((a) => {
          const isAnswer = a === n.article;
          const style = !picked
            ? `${ARTICLE_STYLE[a].bg} text-white`
            : isAnswer
            ? `${ARTICLE_STYLE[a].bg} text-white ring-4 ring-offset-2 ring-yellow-300 dark:ring-offset-gray-900`
            : a === picked
            ? "bg-gray-300 dark:bg-gray-600 text-gray-500 line-through"
            : "bg-gray-100 dark:bg-gray-700 text-gray-400";
          return (
            <button key={a} onClick={() => answer(a)} disabled={!!picked} className={`py-5 rounded-2xl text-2xl font-bold tap-active transition-all ${style}`}>
              {a}
              <div className="text-[11px] font-normal opacity-80">{ARTICLE_STYLE[a].label}</div>
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="mt-4 space-y-3">
          <div className={`text-center font-bold ${picked === n.article ? "text-emerald-600 dark:text-emerald-400" : "text-orange-500"}`}>
            {picked === n.article ? "✅ 答對了！" : `❌ 正確是 ${n.article} ${n.word}`}
          </div>
          {hint && (
            <div className="text-sm bg-sky-50 dark:bg-sky-900/20 text-sky-800 dark:text-sky-200 rounded-xl px-4 py-3">
              💡 {hint.hint}
              {!hint.matches && <span className="block mt-1 font-semibold">⚠️ 這個字是例外，要特別記！</span>}
            </div>
          )}
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <div className="text-base text-gray-900 dark:text-gray-50">{n.ex}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{n.exZh}</div>
            </div>
            <SpeakButton text={n.ex} lang="de" keepShown />
          </div>
          <button onClick={next} className="w-full py-3.5 rounded-xl font-bold bg-blue-500 hover:bg-blue-600 text-white tap-active">
            下一題
          </button>
        </div>
      )}
    </div>
  );
}

const RULE_TABLE: { article: Article; items: string[] }[] = [
  { article: "der", items: ["男性、職業男性：der Vater, der Lehrer", "星期、月份、季節：der Montag, der Mai", "-ling / -ismus / -or / -ig：der Frühling"] },
  { article: "die", items: ["女性：die Mutter, die Lehrerin", "-ung / -heit / -keit / -schaft / -ion / -tät", "大部分 -e 結尾：die Straße, die Lampe"] },
  { article: "das", items: ["縮小詞 -chen / -lein：das Mädchen", "動詞名詞化：das Essen, das Schwimmen", "-um / -ment：das Museum, das Dokument"] },
];

export default function GermanGenderPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [level, setLevel] = useState<string | null>(() => params.get("level"));
  const [playing, setPlaying] = useState<null | "all" | "miss">(null);
  const missCount = loadMisses().length;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [playing]);

  if (playing) {
    return (
      <div className="pb-12">
        <Quiz key={`${level}-${playing}`} level={level} onlyMisses={playing === "miss"} onExit={() => setPlaying(null)} />
      </div>
    );
  }

  return (
    <div className="pb-12">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">🎨 der / die / das 練習</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">看名詞選冠詞，每回 {ROUND} 題，答錯的會自動加入錯題清單</p>

      <div className="mt-5 flex gap-2">
        {[null, ...GERMAN_VOCAB_LEVELS].map((l) => (
          <button
            key={l ?? "all"}
            onClick={() => setLevel(l)}
            className={`flex-1 py-2 rounded-xl text-sm font-bold ${level === l ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"}`}
          >
            {l ?? "全部"}
          </button>
        ))}
      </div>
      <div className="mt-1 text-xs text-gray-400 dark:text-gray-500 text-right">共 {genderNouns(level ?? undefined).length} 個名詞</div>

      <button onClick={() => setPlaying("all")} className="mt-3 w-full py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white tap-active shadow-sm">
        開始練習
      </button>
      <button
        onClick={() => setPlaying("miss")}
        disabled={missCount === 0}
        className="mt-3 w-full py-3 rounded-xl font-bold bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 tap-active disabled:opacity-50"
      >
        只練錯題（{missCount}）
      </button>

      <h3 className="mt-8 mb-3 text-lg font-bold text-gray-900 dark:text-gray-50">詞性規則速查</h3>
      <div className="space-y-3">
        {RULE_TABLE.map((r) => (
          <div key={r.article} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <div className={`text-xl font-bold ${ARTICLE_STYLE[r.article].text}`}>
              {r.article} <span className="text-sm font-normal text-gray-400">{ARTICLE_STYLE[r.article].label}</span>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-gray-700 dark:text-gray-300">
              {r.items.map((i) => (
                <li key={i}>• {i}</li>
              ))}
            </ul>
          </div>
        ))}
        <p className="text-xs text-gray-400 dark:text-gray-500">規則只能猜中大約七到八成，最好的方法還是「名詞一定連冠詞一起背」。</p>
      </div>

      <button onClick={() => navigate("/")} className="mt-8 w-full py-3 rounded-xl text-sm text-gray-500 dark:text-gray-400">
        回德文首頁
      </button>
    </div>
  );
}
