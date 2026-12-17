import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import SpeakButton from "../components/SpeakButton";
import JaText from "../components/JaText";
import SayCheck from "../components/SayCheck";
import ChatWarmup from "../components/ChatWarmup";
import ChatSummary from "../components/ChatSummary";
import SpeakingGoal from "../components/SpeakingGoal";
import { findSpeakingScenario } from "../data/speakingIndex";
import { scenarioLang } from "../data/speakingScenarios";
import { addChatNote, hasChatNote } from "../data/notes";
import {
  canCorrect,
  chat,
  cleanCorrection,
  stripRuby,
  rollFlavor,
  type ChatFlavor,
  isChinese,
  correctionMessages,
  GeminiError,
  hasWebGPU,
  listGeminiModels,
  pickGeminiModel,
  hintPrompt,
  startMessage,
  isModelCached,
  loadAiSettings,
  loadWebLLM,
  parseHints,
  parseReply,
  pingOllama,
  saveAiSettings,
  systemPrompt,
  WEBLLM_MODELS,
  type AiSettings,
  type ChatTopic,
  type Msg,
} from "../lib/aiChat";
import { canRecognize, listenLong, speakLive, unlockSpeech, stopSpeaking, type ListenHandle } from "../lib/speech";
import { useHideGerman } from "../lib/hideGerman";
import { recordAction } from "../lib/streak";
import { markSpeakingDone } from "../lib/speakingProgress";
import { addSpokenSentence, loadMemory, loadTeacher, memoryPrompt, splitFix, usedPhrase, type Teacher } from "../lib/speakingCoach";

interface Turn {
  role: "user" | "assistant";
  raw: string; // what goes back into the model history
  done: boolean;
  fix?: string; // correction of a user turn ("" = checked, fine)
}


type PageTopic = ChatTopic & { scenarioId?: string; phrases?: { text: string; zh: string }[]; teacher?: Teacher };

/** how many key phrases the warm-up drills */
const WARMUP_N = 4;

function useTopic(): PageTopic | null {
  const { scenarioId } = useParams();
  const [params] = useSearchParams();
  if (scenarioId && scenarioId !== "free") {
    const s = findSpeakingScenario(scenarioId);
    if (!s) return null;
    const phrases = s.phrases.slice(0, WARMUP_N);
    return {
      lang: scenarioLang(s),
      title: `${s.emoji} ${s.title}`,
      situation: s.situation,
      aiRole: s.aiRole,
      myRole: s.myRole,
      tasks: s.tasks,
      casual: s.casual,
      scenarioId: s.id,
      phrases,
      targets: phrases.map((p) => p.text),
    };
  }
  // free chat: a fixed AI teacher (picked on the speaking page) who remembers the learner
  const lang = params.get("lang") === "de" ? "de" : "ja";
  const topic = (params.get("topic") ?? "").trim();
  const teacher = loadTeacher(lang);
  return {
    lang,
    title: `${teacher.emoji} 跟 ${teacher.name} 聊天${topic ? `・${topic}` : ""}`,
    situation: topic
      ? `A relaxed chat between two friends about: ${topic}`
      : `A relaxed everyday chat between two friends (you pick a fun, simple topic${lang === "ja" ? ", e.g. food, weekend, hobbies, Japan trips" : ", e.g. weekend, hobbies, travel"})`,
    aiRole: `${teacher.en}. You are the learner's regular conversation partner`,
    myRole: "a Taiwanese friend learning the language",
    tasks: [],
    casual: teacher.casual,
    teacher,
    extra: memoryPrompt(loadMemory(lang)),
  };
}

// ── setup: pick model / Ollama, download, load ───────────────────────────────
function Setup({ settings, setSettings, onReady }: { settings: AiSettings; setSettings: (s: AiSettings) => void; onReady: () => void }) {
  const [gpu, setGpu] = useState<boolean | null>(null);
  const [cached, setCached] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ptext, setPtext] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    hasWebGPU().then(setGpu);
    Promise.all(WEBLLM_MODELS.map(async (m) => [m.id, await isModelCached(m.id)] as const)).then((r) => setCached(Object.fromEntries(r)));
  }, []);

  const [geminiModels, setGeminiModels] = useState<string[]>([]);

  const start = async () => {
    setErr("");
    setLoading(true);
    try {
      if (settings.backend === "webllm") {
        await loadWebLLM(settings.model, (p, t) => {
          setProgress(p);
          setPtext(t);
        });
      } else if (settings.backend === "gemini") {
        if (!settings.geminiKey) throw new Error("請先貼上金鑰");
        const models = await listGeminiModels(settings.geminiKey);
        setGeminiModels(models);
        const model = models.includes(settings.geminiModel) ? settings.geminiModel : pickGeminiModel(models);
        if (!model) throw new Error("這把金鑰找不到可用的 Gemini Flash 模型");
        setSettings({ ...settings, geminiModel: model, geminiModels: models });
      } else {
        const models = await pingOllama(settings.ollamaUrl);
        if (!models.some((m) => m === settings.ollamaModel || m.startsWith(`${settings.ollamaModel}:`)))
          throw new Error(`Ollama 裡沒有 ${settings.ollamaModel}，已安裝：${models.join(", ") || "（無）"}`);
      }
      onReady();
    } catch (e) {
      setErr(
        settings.backend === "gemini"
          ? `Gemini 金鑰不能用：${(e as Error).message}`
          : settings.backend === "ollama"
          ? `連不到 Ollama：${(e as Error).message}。請確認 Ollama 有開，並用 OLLAMA_ORIGINS="*" 啟動。`
          : `載入失敗：${(e as Error).message}。可以改用「輕量」模型再試一次。`,
      );
    } finally {
      setLoading(false);
    }
  };

  const tab = (b: AiSettings["backend"], label: string) => (
    <button
      onClick={() => setSettings({ ...settings, backend: b })}
      className={`py-2 rounded-xl text-sm font-bold tap-active ${settings.backend === b ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-50 shadow-sm" : "text-gray-500 dark:text-gray-400"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="mt-4">
      <div className="grid grid-cols-3 gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-2xl">
        {tab("gemini", "✨ Gemini（推薦）")}
        {tab("webllm", "📱 內建小模型")}
        {tab("ollama", "💻 Mac Ollama")}
      </div>

      {settings.backend === "gemini" ? (
        <div className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300">
          <p>用 Google Gemini 的免費額度，對話品質接近 ChatGPT，手機也能用。只要申請一次免費金鑰：</p>
          <ol className="ml-5 list-decimal space-y-0.5">
            <li>
              打開{" "}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 underline">
                Google AI Studio 金鑰頁
              </a>
              ，用你的 Google 帳號登入
            </li>
            <li>按「Create API key（建立 API 金鑰）」，不用綁信用卡</li>
            <li>複製金鑰，貼到下面</li>
          </ol>
          <input
            value={settings.geminiKey}
            onChange={(e) => setSettings({ ...settings, geminiKey: e.target.value.trim() })}
            placeholder="貼上金鑰（AIza…）"
            type="password"
            autoComplete="off"
            className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 font-mono"
          />
          {geminiModels.length > 0 && (
            <label className="block">
              模型
              <select
                value={settings.geminiModel}
                onChange={(e) => setSettings({ ...settings, geminiModel: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
              >
                {geminiModels.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          )}
          <p className="text-xs text-gray-400">
            金鑰只存在這個瀏覽器裡，只會傳給 Google。免費額度每天有次數上限；Google 可能用免費版的對話內容改進產品，請不要聊個人隱私。
          </p>
        </div>
      ) : settings.backend === "webllm" ? (
        <>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            免費、在你的裝置上執行，對話不會傳出去。第一次要下載模型（建議連 Wi-Fi），之後就不用再下載。小模型的日文偶爾會怪怪的，糾正內容請當參考。
          </p>
          {gpu === false && (
            <p className="mt-2 text-sm text-red-500">這個瀏覽器不支援 WebGPU，跑不動內建模型。請用電腦版 Chrome／Edge，或 iOS 26 以上的 Safari；也可以改用 Mac 的 Ollama。</p>
          )}
          <div className="mt-3 space-y-2">
            {WEBLLM_MODELS.map((m) => (
              <button
                key={m.id}
                onClick={() => setSettings({ ...settings, model: m.id })}
                className={`w-full text-left px-3 py-2.5 rounded-xl border tap-active ${settings.model === m.id ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30" : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"}`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900 dark:text-gray-50">{m.label}</span>
                  <span className="text-xs text-gray-400">{m.size}</span>
                  {cached[m.id] && <span className="ml-auto text-xs font-bold text-emerald-600 dark:text-emerald-400">✓ 已下載</span>}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{m.desc}</div>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300">
          <p>在 Mac 上安裝 Ollama 後，於「終端機」執行下面兩行（第一行下載模型，第二行允許這個網站連線）：</p>
          <pre className="text-xs bg-gray-900 text-gray-100 rounded-xl p-3 overflow-x-auto whitespace-pre-wrap">{`ollama pull ${settings.ollamaModel}\nlaunchctl setenv OLLAMA_ORIGINS "*"   # 然後重新開啟 Ollama`}</pre>
          <label className="block">
            模型名稱
            <input
              value={settings.ollamaModel}
              onChange={(e) => setSettings({ ...settings, ollamaModel: e.target.value.trim() })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
            />
          </label>
          <label className="block">
            網址
            <input
              value={settings.ollamaUrl}
              onChange={(e) => setSettings({ ...settings, ollamaUrl: e.target.value.trim() })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
            />
          </label>
          <p className="text-xs text-gray-400">推薦：qwen2.5:7b（約 4.7 GB）或 gemma3:12b（日文更自然，約 8 GB）。只能在這台 Mac 的瀏覽器使用。</p>
        </div>
      )}

      {loading && settings.backend === "webllm" && (
        <div className="mt-4">
          <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
            <div className="h-full bg-blue-500 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="mt-1 text-xs text-gray-400 break-all">
            {Math.round(progress * 100)}%・{ptext}
          </p>
        </div>
      )}
      {err && <p className="mt-3 text-sm text-red-500">{err}</p>}
      <button
        disabled={loading || (settings.backend === "webllm" && gpu === false)}
        onClick={() => {
          unlockSpeech(); // must happen in the tap so the AI's first line can be read aloud (iOS)
          start();
        }}
        className="mt-4 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 text-white tap-active disabled:opacity-40"
      >
        {loading ? "載入中⋯（第一次會比較久）" : settings.backend === "webllm" && !cached[settings.model] ? "⬇️ 下載模型並開始聊天" : "💬 開始聊天"}
      </button>
    </div>
  );
}

// ── one AI message ───────────────────────────────────────────────────────────
function AiBubble({ raw, done, lang, rate, avatar }: { raw: string; done: boolean; lang: "ja" | "de"; rate: number; avatar?: string }) {
  const p = parseReply(raw, lang);
  const hideAll = useHideGerman() && lang === "de";
  const [showZh, setShowZh] = useState(false);
  const [saved, setSaved] = useState(() => hasChatNote(lang, p.text));
  return (
    <div className="max-w-[88%] flex items-start gap-1.5">
      {avatar && <div className="w-8 h-8 shrink-0 rounded-full bg-orange-100 dark:bg-orange-900/40 flex items-center justify-center text-lg">{avatar}</div>}
      <div className="min-w-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl rounded-tl-sm px-3.5 py-2.5">
        <div className="text-lg text-gray-900 dark:text-gray-50 leading-loose">{p.text && (done || !hideAll) ? <JaText text={p.marked} lang={lang} /> : "⋯"}</div>
        {done && p.zh && (showZh ? <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">{p.zh}</div> : null)}
        {done && p.text && (
          <div className="mt-1.5 flex items-center gap-1 -ml-1.5">
            <SpeakButton text={p.text} lang={lang} rateOverride={rate} live liveEye />
            {p.zh && (
              <button onClick={() => setShowZh((v) => !v)} className="px-2 py-1 text-xs font-bold rounded-lg text-blue-600 dark:text-blue-400 tap-active">
                {showZh ? "隱藏中文" : "中文"}
              </button>
            )}
            <button
              disabled={saved}
              onClick={() => {
                addChatNote(lang, { text: p.text, zh: p.zh || "（AI 聊天）", tag: "AI 聊天" });
                setSaved(true);
              }}
              className="px-2 py-1 text-xs font-bold rounded-lg text-gray-500 dark:text-gray-400 tap-active disabled:text-emerald-600"
            >
              {saved ? "✓ 已收藏" : "📒 收藏"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function FixBox({ fix: raw, lang, rate }: { fix: string; lang: "ja" | "de"; rate: number }) {
  // "SAY: …" = the learner asked in Chinese → show how to say it
  const { say, marked, sentence, why } = splitFix(raw);
  const [saved, setSaved] = useState(() => hasChatNote(lang, sentence));
  return (
    <div className="mt-1.5 max-w-[85%] bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
      <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
        {say ? (
          <>🗣️ {lang === "ja" ? "日文" : "德文"}可以這樣說 <span className="font-normal opacity-70">（聽一下，再試著說說看）</span></>
        ) : (
          <>✏️ 更自然的說法 <span className="font-normal opacity-70">（AI 建議，僅供參考）</span></>
        )}
      </div>
      <div className="text-base text-gray-900 dark:text-gray-50 leading-loose"><JaText text={marked} lang={lang} /></div>
      {why && <div className="text-xs text-amber-800 dark:text-amber-200">{why}</div>}
      <div className="mt-1 flex flex-wrap items-start gap-1 -ml-1.5">
        <SpeakButton text={sentence} lang={lang} rateOverride={rate} live />
        <SayCheck target={sentence} lang={lang} compact />
        <button
          disabled={saved}
          onClick={() => {
            addChatNote(lang, { text: sentence, zh: why.replace(/^[（(]|[）)]$/g, "") || (say ? "（AI 教的說法）" : "（AI 糾正）"), tag: say ? "AI 教的說法" : "AI 糾正" });
            setSaved(true);
          }}
          className="px-2 py-1 text-xs font-bold rounded-lg text-gray-500 dark:text-gray-400 tap-active disabled:text-emerald-600"
        >
          {saved ? "✓ 已收藏" : "📒 收藏"}
        </button>
      </div>
    </div>
  );
}

// ── page ─────────────────────────────────────────────────────────────────────
export default function AiChatPage() {
  const navigate = useNavigate();
  const topic = useTopic();
  const [settings, setSettingsState] = useState(loadAiSettings);
  const [ready, setReady] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState<ListenHandle | null>(null);
  /** mic language: target language, or Chinese for "how do I say …?" questions */
  const [micZh, setMicZh] = useState(false);
  const [hints, setHints] = useState<{ text: string; zh: string }[]>([]);
  const [err, setErr] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  /** personality + hidden surprise, re-rolled on ↺ 重新開始 (Gemini only) */
  const [flavor, setFlavor] = useState<ChatFlavor>(rollFlavor);
  /** Speak-style warm-up (key phrases) before a scenario chat */
  const [warmDone, setWarmDone] = useState(false);
  /** 📝 end-of-chat summary is showing */
  const [ending, setEnding] = useState(false);
  /** bumps the daily-goal bar after each sentence */
  const [spoken, setSpoken] = useState(0);

  const setSettings = (s: AiSettings) => {
    setSettingsState(s);
    saveAiSettings(s);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, hints]);

  if (!topic) return <p className="text-center text-gray-400 mt-10">找不到這個情境</p>;
  const lang = topic.lang;

  const history = (ts: Turn[]): Msg[] => {
    // keep the prompt small for 4k-context models: system + opening + last 10 turns
    const msgs: Msg[] = ts.map((t) => ({ role: t.role, content: t.raw }));
    const tail = msgs.length > 10 ? msgs.slice(-10) : msgs;
    return [{ role: "system", content: sys(flavor) }, ...(tail[0]?.role === "assistant" ? [{ role: "user" as const, content: startMessage(topic) }] : []), ...tail];
  };

  const gemini = settings.backend === "gemini";
  const sys = (f: ChatFlavor) => systemPrompt(topic, gemini, gemini ? f : undefined);
  // Gemini is strong enough for variety; small local models get confused at high temperature
  const temp = gemini ? 0.9 : 0.4;

  const send = async (text: string | null, f: ChatFlavor = flavor) => {
    if (busy) return;
    setErr("");
    setHints([]);
    stopSpeaking();
    const base: Turn[] = text ? [...turns, { role: "user", raw: text, done: true }] : []; // null = (re)start → fresh conversation (turns may be stale here)
    const msgs = text ? history(base) : [{ role: "system" as const, content: sys(f) }, { role: "user" as const, content: startMessage(topic) }];
    setTurns([...base, { role: "assistant", raw: "", done: false }]);
    setInput("");
    setBusy(true);
    try {
      const out = await chat(settings, msgs, (t) => setTurns([...base, { role: "assistant", raw: t, done: false }]), 220, temp);
      setTurns([...base, { role: "assistant", raw: out, done: true }]);
      if (settings.backend === "gemini") setSettingsState(loadAiSettings()); // model may have been switched after a 429
      const p = parseReply(out, lang);
      if (settings.autoSpeak && p.text) speakLive(p.text, lang, settings.rate);
      if (text) {
        recordAction();
        addSpokenSentence();
        setSpoken((n) => n + 1);
      }
      if (text && settings.backend === "gemini") {
        // strong model: the correction came in the same reply (FIX line) — one request per turn
        const fix = cleanCorrection(p.fix || "OK", text);
        const ui = base.length - 1;
        setTurns((cur) => cur.map((t, k) => (k === ui ? { ...t, fix } : t)));
      } else if (text && canCorrect(settings) && !isChinese(text, lang)) {
        // grammar check of what the user said, shown under their bubble
        const fix = cleanCorrection(await chat(settings, correctionMessages(lang, text), () => {}, 100, 0), text);
        const ui = base.length - 1;
        setTurns((cur) => cur.map((t, k) => (k === ui ? { ...t, fix } : t)));
      }
    } catch (e) {
      setErr(
        e instanceof GeminiError && e.status >= 500
          ? "Google 的 Gemini 現在太多人在用（伺服器忙碌，不是你的問題）。已自動換了幾個模型都在忙，請等 1 分鐘再按送出。"
          : e instanceof GeminiError && e.status === 408
          ? "Gemini 這幾個模型目前都沒有回應（Google 免費版有時會塞車）。請等一下再按送出，或在設定裡換一個 Lite 模型。"
          : e instanceof GeminiError && e.status === 429
          ? `這把金鑰的 Gemini 免費額度目前都用完了（已自動換了幾個模型都不行）。通常是每分鐘次數太多，等 1 分鐘再試；如果一直出現，就是今天的額度用完，明天會恢復。`
          : `AI 沒有回應：${(e as Error).message}`,
      );
      setTurns(base);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    stopSpeaking();
    setEnding(false);
    setTurns([]);
    setHints([]);
    const f = rollFlavor();
    setFlavor(f);
    send(null, f);
  };

  const finish = () => {
    stopSpeaking();
    listening?.stop();
    setHints([]);
    if (topic.scenarioId && turns.some((t) => t.role === "user")) markSpeakingDone(topic.scenarioId);
    setEnding(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const userSaid = turns.filter((t) => t.role === "user").map((t) => stripRuby(t.raw));

  const askHint = async () => {
    if (busy) return;
    setBusy(true);
    setHints([]);
    try {
      const out = await chat(settings, [...history(turns), { role: "user", content: hintPrompt(topic) }], () => {}, 120);
      const hs = parseHints(out, lang);
      setHints(hs);
      if (hs.length === 0) setErr("這次沒想到提示，再按一次試試");
    } catch (e) {
      setErr(`提示失敗：${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const mic = async () => {
    if (listening) {
      listening.stop();
      return;
    }
    stopSpeaking();
    unlockSpeech();
    setErr("");
    // keeps listening through pauses until the learner taps 🎤 again ("完成")
    let h: ListenHandle;
    try {
      h = listenLong(lang, micZh ? "zh-TW" : undefined, (t) => setInput(t));
    } catch (e) {
      setErr(`麥克風啟動失敗（${(e as Error).message}），請再按一次 🎤`);
      return;
    }
    setListening(h);
    try {
      const alts = await h.result;
      if (alts[0]) send(alts[0]);
      else {
        setInput("");
        setErr("沒聽到聲音 🤔 請再按 🎤，靠近麥克風一點說；說完再按「完成」。");
      }
    } catch (e) {
      const m = (e as Error).message;
      setErr(
        m === "not-allowed" || m === "service-not-allowed"
          ? "瀏覽器沒有允許使用麥克風。請到瀏覽器設定允許這個網站用麥克風，再重新整理。"
          : m === "audio-capture"
            ? "找不到麥克風（或被其他 App 佔用），請檢查後再試。"
            : m === "network"
              ? "語音辨識需要網路，請確認連線後再試。"
              : `麥克風出錯了（${m}），請再按一次 🎤`,
      );
    } finally {
      setListening(null);
    }
  };

  return (
    <div className="pb-40">
      <button onClick={() => navigate(-1)} className="mb-3 text-sm text-blue-600 dark:text-blue-400 tap-active">
        ‹ 返回
      </button>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">{topic.title}</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
        {topic.teacher ? `${topic.teacher.name}：${topic.teacher.zh}` : `AI 扮演：${topic.aiRole}`}
      </p>
      {gemini && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          這次的個性：<span className="font-bold text-gray-700 dark:text-gray-200">{flavor.persona.zh}</span>
          <span className="opacity-70">・會有一個小狀況（不先告訴你）・按 ↺ 重新開始換一組</span>
        </p>
      )}
      <div className="mt-1.5">
        <SpeakingGoal compact bump={spoken} />
      </div>
      {topic.teacher && topic.extra && <p className="mt-1 text-xs text-gray-400">🧠 {topic.teacher.name} 記得你上次聊過的事</p>}
      {ready && !ending && (topic.targets?.length ?? 0) > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {topic.targets!.map((p) => {
            const ok = usedPhrase(p, userSaid, lang);
            return (
              <span key={p} className={`px-2 py-0.5 rounded-full text-xs ${ok ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-bold" : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"}`}>
                {ok ? "✓ " : "🎯 "}
                {p}
              </span>
            );
          })}
        </div>
      )}
      {topic.tasks.length > 0 && (
        <details className="mt-2 text-sm text-gray-600 dark:text-gray-300">
          <summary className="cursor-pointer font-bold">🎯 我的任務（{topic.tasks.length}）</summary>
          <ol className="mt-1 ml-5 list-decimal space-y-0.5">
            {topic.tasks.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </details>
      )}

      {!warmDone && topic.phrases?.length ? (
        <ChatWarmup phrases={topic.phrases} lang={lang} onDone={() => setWarmDone(true)} />
      ) : !ready ? (
        <Setup
          settings={settings}
          setSettings={setSettings}
          onReady={() => {
            setReady(true);
            send(null);
          }}
        />
      ) : ending ? (
        <ChatSummary turns={turns} topic={topic} settings={settings} remember={!!topic.teacher} onRestart={restart} onBack={() => navigate(-1)} />
      ) : (
        <>
          <div className="mt-4 space-y-3">
            {turns.map((t, i) =>
              t.role === "user" ? (
                <div key={i} className="flex flex-col items-end">
                  <div className="max-w-[85%] bg-blue-500 text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-lg leading-loose"><JaText text={t.raw} lang={lang} /></div>
                  {t.fix === undefined && i === turns.length - 2 && busy && <div className="mt-1 text-xs text-gray-400">檢查文法中⋯</div>}
                  {t.fix === "" && <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">✓ 說得很好</div>}
                  {t.fix && <FixBox fix={t.fix} lang={lang} rate={settings.rate} />}
                </div>
              ) : (
                <div key={i} className="flex">
                  <AiBubble raw={t.raw} done={t.done} lang={lang} rate={settings.rate} avatar={topic.teacher?.emoji} />
                </div>
              ),
            )}
            {hints.length > 0 && (
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-3 space-y-2">
                <div className="text-xs font-bold text-blue-700 dark:text-blue-300">💡 可以這樣回答（點一下送出）</div>
                {hints.map((h) => (
                  <button key={h.text} onClick={() => send(stripRuby(h.text))} className="block w-full text-left tap-active">
                    <div className="text-base text-gray-900 dark:text-gray-50 leading-loose"><JaText text={h.text} lang={lang} /></div>
                    {h.zh && <div className="text-xs text-gray-500 dark:text-gray-400">{h.zh}</div>}
                  </button>
                ))}
              </div>
            )}
            {err && <p className="text-sm text-red-500">{err}</p>}
            <div ref={endRef} />
          </div>

          <div className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-200 dark:border-gray-800 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="max-w-2xl mx-auto">
              <div className="flex items-center gap-2 mb-2 text-xs">
                <button onClick={askHint} disabled={busy || turns.length === 0} className="px-2.5 py-1 rounded-full font-bold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 tap-active disabled:opacity-40">
                  💡 提示
                </button>
                <label className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <input type="checkbox" checked={settings.autoSpeak} onChange={(e) => setSettings({ ...settings, autoSpeak: e.target.checked })} />
                  自動朗讀
                </label>
                <div className="flex items-center gap-0.5 text-gray-500 dark:text-gray-400">
                  語速
                  {([
                    [0.6, "慢"],
                    [0.8, "中"],
                    [1.0, "正常"],
                  ] as const).map(([r, label]) => (
                    <button
                      key={r}
                      onClick={() => setSettings({ ...settings, rate: r })}
                      className={`px-2 py-1 rounded-full font-bold tap-active ${settings.rate === r ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-800"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={restart}
                  disabled={busy}
                  className="ml-auto px-2.5 py-1 rounded-full font-bold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 tap-active disabled:opacity-40"
                >
                  ↺
                </button>
                <button
                  onClick={finish}
                  disabled={busy || userSaid.length === 0}
                  className="px-2.5 py-1 rounded-full font-bold bg-emerald-500 text-white tap-active disabled:opacity-40"
                >
                  📝 結束
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  unlockSpeech();
                  if (input.trim()) send(input.trim());
                }}
                className="flex items-center gap-2"
              >
                {canRecognize() && (
                  <button
                    type="button"
                    onClick={() => setMicZh(!micZh)}
                    disabled={!!listening}
                    aria-label="切換麥克風語言"
                    title="麥克風要聽日文還是中文"
                    className={`w-9 h-9 shrink-0 rounded-full text-sm font-bold tap-active disabled:opacity-40 ${micZh ? "bg-amber-400 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200"}`}
                  >
                    {micZh ? "中" : lang === "ja" ? "日" : "德"}
                  </button>
                )}
                {canRecognize() && (
                  <button
                    type="button"
                    onClick={mic}
                    disabled={busy && !listening}
                    aria-label="用說的"
                    className={`w-12 h-12 shrink-0 rounded-full text-xl tap-active disabled:opacity-40 ${listening ? "bg-red-500 text-white text-xs font-bold animate-pulse" : "bg-gradient-to-br from-orange-500 to-pink-500 text-white"}`}
                  >
                    {listening ? "完成" : "🎤"}
                  </button>
                )}
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={listening ? (micZh ? "請用中文說，說完按「完成」" : "請說，說完按「完成」") : lang === "ja" ? "用日文說，不會說就用中文問" : "Auf Deutsch，不會說就用中文問"}
                  className="flex-1 min-w-0 px-4 py-3 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"
                />
                <button type="submit" disabled={busy || !input.trim()} className="w-12 h-12 shrink-0 rounded-full bg-blue-500 text-white text-lg font-bold tap-active disabled:opacity-40">
                  ↑
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
