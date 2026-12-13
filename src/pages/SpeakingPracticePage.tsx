import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import Furigana from "../components/Furigana";
import SpeakingGoal from "../components/SpeakingGoal";
import { TEACHERS, loadMemory, loadTeacher, saveMemory, saveTeacher } from "../lib/speakingCoach";
import { recordAction } from "../lib/streak";
import {
  SPEAKING_CATEGORIES,
  buildChatGptPrompt,
  scenarioLang,
  type PromptOptions,
  type SpeakingCategory,
  type SpeakingScenario,
} from "../data/speakingScenarios";
import { findSpeakingScenario, getSpeakingScenarios } from "../data/speakingIndex";
import { useLanguage, type Lang } from "../lib/language";
import {
  loadPhraseStars,
  loadSpeakingOpts,
  loadSpeakingProgress,
  togglePhraseStar,
  markSpeakingDone,
  saveSpeakingOpts,
  type SpeakingRecord,
} from "../lib/speakingProgress";

const DEFAULT_OPTS: PromptOptions = { correction: "each", hints: true };

function Stars({ n }: { n: number }) {
  return (
    <span className="text-amber-400 text-xs tracking-tight" aria-label={`難度 ${n}`}>
      {"★".repeat(n)}
      <span className="text-gray-300 dark:text-gray-600">{"★".repeat(3 - n)}</span>
    </span>
  );
}

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="mb-4 text-sm text-blue-600 dark:text-blue-400 flex items-center gap-1 tap-active"
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
      </svg>
      {label}
    </button>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// ── Free-topic AI chat ───────────────────────────────────────────────────────

function FreeTopic({ lang }: { lang: Lang }) {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [teacher, setTeacher] = useState(() => loadTeacher(lang));
  const [memory, setMemory] = useState(() => loadMemory(lang));
  const go = () => navigate(`/speaking/chat/free?lang=${lang}&topic=${encodeURIComponent(topic.trim())}`);
  return (
    <div className="mt-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="font-bold text-gray-900 dark:text-gray-50">💬 跟固定的 AI 老師自由聊天</div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">選一位老師，每次都跟他聊。聊完按「📝 結束」，老師會記住你（用 Gemini 時）。</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {TEACHERS[lang].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              saveTeacher(lang, t.id);
              setTeacher(t);
            }}
            className={`px-2 py-2 rounded-xl border text-center tap-active ${teacher.id === t.id ? "border-orange-400 bg-orange-50 dark:bg-orange-900/30" : "border-gray-200 dark:border-gray-700"}`}
          >
            <div className="text-2xl">{t.emoji}</div>
            <div className="text-sm font-bold text-gray-900 dark:text-gray-50">{t.name}</div>
            <div className="text-[10px] leading-tight text-gray-500 dark:text-gray-400">{t.zh}</div>
          </button>
        ))}
      </div>
      {memory.length > 0 && (
        <details className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          <summary className="cursor-pointer font-bold">🧠 老師記得你的事（{memory.length}）</summary>
          <ul className="mt-1 ml-4 list-disc space-y-0.5">
            {memory.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <button
            onClick={() => {
              saveMemory(lang, []);
              setMemory([]);
            }}
            className="mt-1 text-red-500 font-bold tap-active"
          >
            清除記憶
          </button>
        </details>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className="mt-2 flex gap-2"
      >
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder={lang === "de" ? "主題（可空白）：Wochenende、Hobbys" : "主題（可空白，讓老師決定）：週末、美食"}
          className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-50"
        />
        <button type="submit" className="px-4 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active">
          開聊
        </button>
      </form>
    </div>
  );
}

// ── ⭐ starred phrases across all scenarios ───────────────────────────────────

function StarredPhrases({ lang }: { lang: Lang }) {
  const navigate = useNavigate();
  const [stars, setStars] = useState(() => loadPhraseStars());
  const [open, setOpen] = useState(false);
  const list = getSpeakingScenarios(lang).flatMap((sc) =>
    sc.phrases.map((p, i) => ({ sid: `sp-${sc.id}-${i}`, p, sc })).filter((x) => stars.has(x.sid)),
  );
  return (
    <div className="mt-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-4">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <div className="font-bold text-gray-900 dark:text-gray-50">⭐ 星號短句 {list.length}</div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {list.length ? "還不熟的短句集中在這裡複習" : "在情境裡的短句按 ☆ 加星號，就會集中到這裡"}
          </p>
        </div>
        {list.length > 0 && (
          <>
            <button onClick={() => setOpen((v) => !v)} className="px-3 py-1.5 rounded-full text-sm font-bold bg-white dark:bg-gray-800 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 tap-active">
              {open ? "收起" : "看清單"}
            </button>
            <button
              onClick={() => navigate(`/drill/session?lang=${lang}&level=${lang === "ja" ? "N4" : "A1"}&topic=sp-star&mode=speak`)}
              className="px-3 py-1.5 rounded-full text-sm font-bold bg-gradient-to-r from-amber-400 to-orange-500 text-white tap-active"
            >
              🗣️ 複習
            </button>
          </>
        )}
      </div>
      {open && (
        <div className="mt-3 bg-white dark:bg-gray-800 rounded-xl divide-y divide-gray-100 dark:divide-gray-700">
          {list.map(({ sid, p, sc }) => (
            <div key={sid} className="flex items-center gap-2 px-3 py-2.5">
              <div className="flex-1 min-w-0">
                <p className="text-base text-gray-900 dark:text-gray-50 leading-loose">{lang === "ja" ? <Furigana text={p.text} /> : p.text}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {p.zh}・{sc.emoji} {sc.title}
                </p>
              </div>
              <button onClick={() => setStars(togglePhraseStar(sid))} aria-label="取消星號" className="p-1.5 text-xl leading-none text-amber-400 tap-active">
                ★
              </button>
              <SpeakButton text={p.text} lang={lang} noStar />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── List view ────────────────────────────────────────────────────────────────

function ScenarioList({ progress, lang }: { progress: Record<string, SpeakingRecord>; lang: Lang }) {
  const navigate = useNavigate();
  const SPEAKING_SCENARIOS = getSpeakingScenarios(lang);
  const [cat, setCat] = useState<SpeakingCategory | "all">("all");
  const [showHow, setShowHow] = useState(false);

  const list = cat === "all" ? SPEAKING_SCENARIOS : SPEAKING_SCENARIOS.filter((s) => s.category === cat);
  const doneCount = SPEAKING_SCENARIOS.filter((s) => progress[s.id]).length;

  const pickRandom = () => {
    const undone = SPEAKING_SCENARIOS.filter((s) => !progress[s.id]);
    const pool = undone.length > 0 ? undone : SPEAKING_SCENARIOS;
    const s = pool[Math.floor(Math.random() * pool.length)];
    navigate(`/speaking/${s.id}`);
  };

  return (
    <div className="pb-12">
      <BackButton onClick={() => navigate("/")} label="首頁" />

      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">AI 口說陪練</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
        {lang === "de" ? "🇩🇪 德文 A1～B1 情境" : "🇯🇵 日文 N4 情境"}：選一個情境 → 直接跟免費 AI 聊天，或複製指令到 ChatGPT
      </p>

      {/* Progress + random */}
      <div className="mt-4 flex gap-3">
        <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="text-xs text-gray-500 dark:text-gray-400">已練習情境</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-50 tabular-nums">
            {doneCount}
            <span className="text-sm font-medium text-gray-400"> / {SPEAKING_SCENARIOS.length}</span>
          </div>
          <div className="mt-2 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${(doneCount / SPEAKING_SCENARIOS.length) * 100}%` }}
            />
          </div>
        </div>
        <button
          onClick={pickRandom}
          className="w-28 bg-gradient-to-br from-emerald-500 to-teal-500 text-white rounded-2xl p-4 flex flex-col items-center justify-center tap-active shadow-sm"
        >
          <span className="text-2xl">🎲</span>
          <span className="text-sm font-bold mt-1">隨機情境</span>
        </button>
      </div>

      <SpeakingGoal />
      <FreeTopic lang={lang} />
      <StarredPhrases lang={lang} />

      {/* How to */}
      <div className="mt-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4">
        <button onClick={() => setShowHow(!showHow)} className="w-full flex items-center justify-between text-left tap-active">
          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">💡 怎麼練最有效？</span>
          <span className={`text-emerald-500 transition-transform ${showHow ? "rotate-180" : ""}`}>▾</span>
        </button>
        {showHow && (
          <ol className="mt-3 space-y-2 text-sm text-gray-700 dark:text-gray-300 list-decimal pl-5">
            <li><b>先暖身</b>：把「必背短句」每句聽一次、跟著念 2～3 遍。</li>
            <li><b>複製指令</b>，貼到 ChatGPT 送出。</li>
            <li>切到 <b>🎙️ 語音模式</b> 用嘴巴回答——不要打字，口說才會進步。</li>
            <li>卡住就說「<b>ヒント</b>」，ChatGPT 會給你可以直接用的短句。</li>
            <li>練完回來按 <b>✅ 練完了</b>。同一情境隔幾天再練一次，換個說法挑戰自己。</li>
          </ol>
        )}
      </div>

      {/* Category chips */}
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {[{ id: "all" as const, label: "全部", emoji: "✨" }, ...SPEAKING_CATEGORIES].map((c) => (
          <button
            key={c.id}
            onClick={() => setCat(c.id)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors tap-active ${
              cat === c.id
                ? "bg-gray-900 dark:bg-gray-50 text-white dark:text-gray-900"
                : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
            }`}
          >
            {c.emoji} {c.label}
          </button>
        ))}
      </div>

      {/* Scenario cards */}
      <div className="mt-4 space-y-3">
        {list.map((s) => {
          const rec = progress[s.id];
          return (
            <button
              key={s.id}
              onClick={() => navigate(`/speaking/${s.id}`)}
              className="w-full bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-4 text-left tap-active hover:shadow-sm transition-shadow"
            >
              <div className="text-3xl w-10 text-center">{s.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900 dark:text-gray-50">{s.title}</span>
                  <Stars n={s.stars} />
                  {s.level && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300">{s.level}</span>
                  )}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 truncate">{s.titleJa}</div>
              </div>
              {rec ? (
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">✓ ×{rec.count}</div>
                  <div className="text-[11px] text-gray-400">{rec.last}</div>
                </div>
              ) : (
                <svg className="w-5 h-5 text-gray-300 dark:text-gray-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Detail view ──────────────────────────────────────────────────────────────

function ScenarioDetail({
  s,
  progress,
  onDone,
}: {
  s: SpeakingScenario;
  progress: Record<string, SpeakingRecord>;
  onDone: () => void;
}) {
  const navigate = useNavigate();
  const [opts, setOpts] = useState<PromptOptions>(() => loadSpeakingOpts(DEFAULT_OPTS));
  const [showPrompt, setShowPrompt] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [justDone, setJustDone] = useState(false);

  const lang = scenarioLang(s);
  const SPEAKING_SCENARIOS = getSpeakingScenarios(lang);
  const prompt = buildChatGptPrompt(s, opts);
  const [stars, setStars] = useState(() => loadPhraseStars());
  const rec = progress[s.id];
  const idx = SPEAKING_SCENARIOS.findIndex((x) => x.id === s.id);
  const next = SPEAKING_SCENARIOS[(idx + 1) % SPEAKING_SCENARIOS.length];

  const updateOpts = (patch: Partial<PromptOptions>) => {
    const o = { ...opts, ...patch };
    setOpts(o);
    saveSpeakingOpts(o);
  };

  const flash = (key: string) => {
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleCopy = async () => {
    if (await copyText(prompt)) flash("prompt");
  };

  const handleOpenChatGpt = async () => {
    await copyText(prompt);
    flash("open");
    window.open(`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`, "_blank", "noopener");
  };

  const handleDone = () => {
    onDone();
    setJustDone(true);
  };

  return (
    <div className="pb-12">
      <BackButton onClick={() => navigate("/speaking")} label="所有情境" />

      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="text-5xl">{s.emoji}</div>
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">{s.title}</h2>
          <div className="text-base text-gray-500 dark:text-gray-400">{s.titleJa}</div>
          <div className="mt-1 flex items-center gap-2">
            <Stars n={s.stars} />
            {s.casual && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-300 font-medium">
                朋友口語
              </span>
            )}
            {rec && <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">已練 {rec.count} 次・{rec.last}</span>}
          </div>
        </div>
      </div>

      {/* Situation & roles */}
      <div className="mt-5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
        <p className="text-base text-gray-800 dark:text-gray-200">{s.situation}</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3">
            <div className="text-xs font-bold text-blue-600 dark:text-blue-300 mb-0.5">🙋 你</div>
            <div className="text-gray-700 dark:text-gray-300">{s.myRole}</div>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-3">
            <div className="text-xs font-bold text-purple-600 dark:text-purple-300 mb-0.5">🤖 ChatGPT</div>
            <div className="text-gray-700 dark:text-gray-300">{s.aiRole}</div>
          </div>
        </div>
      </div>

      {/* Tasks */}
      <h3 className="mt-6 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">🎯 你的任務</h3>
      <ol className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
        {s.tasks.map((t, i) => (
          <li key={i} className="flex items-center gap-3 px-4 py-3 text-base text-gray-800 dark:text-gray-200">
            <span className="w-6 h-6 flex-shrink-0 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">
              {i + 1}
            </span>
            {t}
          </li>
        ))}
      </ol>

      {/* Phrases */}
      <h3 className="mt-6 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">🗣️ 必背短句（先跟著念再去聊）</h3>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
        {s.phrases.map((p, i) => {
          const sid = `sp-${s.id}-${i}`;
          const on = stars.has(sid);
          return (
            <div key={i} className={`flex items-center gap-2 px-4 py-3 ${on ? "bg-amber-50/60 dark:bg-amber-900/10" : ""}`}>
              <div className="flex-1 min-w-0">
                <p className="text-base font-medium text-gray-900 dark:text-gray-50 leading-loose">{lang === "ja" ? <Furigana text={p.text} /> : p.text}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{p.zh}</p>
              </div>
              <button
                onClick={() => setStars(togglePhraseStar(sid))}
                aria-label={on ? "取消星號" : "加星號"}
                title={on ? "取消星號" : "還不熟，加星號多複習"}
                className={`p-1.5 text-xl leading-none tap-active ${on ? "text-amber-400" : "text-gray-300 dark:text-gray-600"}`}
              >
                {on ? "★" : "☆"}
              </button>
              <SpeakButton text={p.text} lang={lang} noStar />
            </div>
          );
        })}
      </div>

      <button
        onClick={() => navigate(`/speaking/chat/${s.id}`)}
        className="mt-4 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active shadow-sm"
      >
        💬 直接跟 AI 聊這個情境（免費・在你的裝置上跑）
      </button>

      <button
        onClick={() => navigate(`/drill/session?lang=${lang}&level=${s.level ?? "N4"}&topic=sp-${s.id}&mode=speak`)}
        className="mt-3 w-full py-3 rounded-xl font-bold bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-300 border border-orange-200 dark:border-orange-800 tap-active"
      >
        🗣️ 先用短句特訓把這幾句練熟
      </button>

      {/* Grammar */}
      <h3 className="mt-6 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">📐 這個情境會用到的{lang === "de" ? ` ${s.level} ` : " N4 "}文法</h3>
      <div className="flex flex-wrap gap-2">
        {s.grammar.map((g) => (
          <span key={g} className="px-3 py-1.5 rounded-full text-sm bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            {g}
          </span>
        ))}
      </div>

      {/* Options */}
      <h3 className="mt-6 mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">⚙️ 練習方式</h3>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 space-y-4">
        <div>
          <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">什麼時候糾正我？</div>
          <div className="grid grid-cols-2 gap-2">
            {([
              ["each", "每句馬上糾正", "邊聊邊學"],
              ["end", "最後一次檢討", "模擬真實對話"],
            ] as const).map(([v, label, sub]) => (
              <button
                key={v}
                onClick={() => updateOpts({ correction: v })}
                className={`rounded-xl px-3 py-2 text-left transition-colors tap-active ${
                  opts.correction === v
                    ? "bg-emerald-500 text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                }`}
              >
                <div className="text-sm font-bold">{label}</div>
                <div className="text-xs opacity-75">{sub}</div>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">ChatGPT 要附中文翻譯嗎？</div>
          <div className="grid grid-cols-2 gap-2">
            {([
              [true, "附中文", "比較輕鬆"],
              [false, "只有日文", "挑戰聽力"],
            ] as const).map(([v, label, sub]) => (
              <button
                key={label}
                onClick={() => updateOpts({ hints: v })}
                className={`rounded-xl px-3 py-2 text-left transition-colors tap-active ${
                  opts.hints === v
                    ? "bg-emerald-500 text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                }`}
              >
                <div className="text-sm font-bold">{label}</div>
                <div className="text-xs opacity-75">{sub}</div>
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={() => setShowPrompt(!showPrompt)}
          className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
        >
          {showPrompt ? "隱藏指令內容 ▴" : "查看指令內容 ▾"}
        </button>
        {showPrompt && (
          <pre className="whitespace-pre-wrap text-xs leading-relaxed bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 rounded-xl p-3 max-h-72 overflow-y-auto">
            {prompt}
          </pre>
        )}
      </div>

      {/* Actions */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          onClick={handleCopy}
          className={`py-3.5 rounded-xl font-bold transition-colors tap-active ${
            copied === "prompt"
              ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"
              : "bg-gray-900 dark:bg-gray-50 text-white dark:text-gray-900"
          }`}
        >
          {copied === "prompt" ? "✓ 已複製" : "📋 複製指令"}
        </button>
        <button
          onClick={handleOpenChatGpt}
          className="py-3.5 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-white tap-active"
        >
          {copied === "open" ? "✓ 已複製並開啟" : "🤖 開啟 ChatGPT"}
        </button>
      </div>
      <p className="mt-2 text-xs text-center text-gray-400 dark:text-gray-500">
        若 ChatGPT 沒有自動帶入指令，直接長按輸入框貼上即可（已自動複製）
      </p>

      {/* Done */}
      <div className="mt-8 border-t border-gray-200 dark:border-gray-700 pt-6">
        {justDone ? (
          <div className="text-center">
            <div className="text-4xl">🎉</div>
            <p className="mt-2 font-bold text-gray-900 dark:text-gray-50">太棒了！已記錄這次練習</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">建議把 ChatGPT 糾正你的句子再念 3 遍</p>
            <button
              onClick={() => navigate(`/speaking/${next.id}`)}
              className="mt-4 w-full py-3.5 rounded-xl font-bold bg-blue-500 hover:bg-blue-600 text-white tap-active"
            >
              下一個情境：{next.emoji} {next.title} →
            </button>
          </div>
        ) : (
          <button
            onClick={handleDone}
            className="w-full py-3.5 rounded-xl font-bold border-2 border-emerald-500 text-emerald-600 dark:text-emerald-400 tap-active hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
          >
            ✅ 練完了
          </button>
        )}
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SpeakingPracticePage() {
  const { scenarioId } = useParams<{ scenarioId?: string }>();
  const [progress, setProgress] = useState(() => loadSpeakingProgress());
  const lang = useLanguage();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [scenarioId]);

  const scenario = scenarioId ? findSpeakingScenario(scenarioId) : undefined;

  if (!scenario) return <ScenarioList progress={progress} lang={lang} />;

  return (
    <ScenarioDetail
      key={scenario.id}
      s={scenario}
      progress={progress}
      onDone={() => {
        setProgress(markSpeakingDone(scenario.id));
        recordAction();
      }}
    />
  );
}
