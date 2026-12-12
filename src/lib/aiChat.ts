/**
 * AI 口說聊天：free, on-device LLM.
 *  - "webllm": model runs in the browser via WebGPU (@mlc-ai/web-llm, lazy-loaded; weights
 *    are downloaded once from Hugging Face and cached by the browser).
 *  - "ollama": optional, the user's own Ollama on this computer (OpenAI-compatible API).
 *  - "gemini": Google Gemini API free tier with the user's own key (stored only in this
 *    browser's localStorage, sent only to generativelanguage.googleapis.com).
 * Nothing is sent to a paid service.
 */
import type { MLCEngineInterface } from "@mlc-ai/web-llm";

export type Backend = "webllm" | "ollama" | "gemini";

export interface ChatModel {
  id: string;
  label: string;
  size: string;
  desc: string;
  /** small models give wrong corrections → skip the grammar check for them */
  canCorrect: boolean;
}

export const WEBLLM_MODELS: ChatModel[] = [
  { id: "Qwen3-4B-q4f16_1-MLC", label: "標準（推薦）", size: "約 2.3 GB", desc: "Qwen3 4B：會糾正你的日文（約 7～8 成準），Mac／電腦最順", canCorrect: true },
  { id: "Qwen3-1.7B-q4f16_1-MLC", label: "手機試用版", size: "約 1.1 GB", desc: "Qwen3 1.7B：較舊手機也許跑得動，但日文常出錯，不做糾正", canCorrect: false },
];

export function canCorrect(s: AiSettings): boolean {
  return s.backend !== "webllm" || (WEBLLM_MODELS.find((m) => m.id === s.model)?.canCorrect ?? false);
}

export interface AiSettings {
  backend: Backend;
  model: string;
  ollamaUrl: string;
  ollamaModel: string;
  geminiKey: string;
  geminiModel: string;
  /** Flash models available to this key, best first (from listGeminiModels) */
  geminiModels: string[];
  autoSpeak: boolean;
  /** speaking speed of the AI voice (browser TTS rate) */
  rate: number;
}

const KEY = "jp-learner:ai-chat";

export function loadAiSettings(): AiSettings {
  const def: AiSettings = {
    backend: "gemini",
    model: WEBLLM_MODELS[0].id,
    ollamaUrl: "http://localhost:11434",
    ollamaModel: "qwen2.5:7b",
    geminiKey: "",
    geminiModel: "",
    geminiModels: [],
    autoSpeak: true,
    rate: 0.8,
  };
  try {
    const s: AiSettings = { ...def, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    if (!WEBLLM_MODELS.some((m) => m.id === s.model)) s.model = def.model;
    return s;
  } catch {
    return def;
  }
}

export function saveAiSettings(s: AiSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export async function hasWebGPU(): Promise<boolean> {
  const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
  if (!gpu) return false;
  try {
    return (await gpu.requestAdapter()) != null;
  } catch {
    return false;
  }
}

export async function isModelCached(model: string): Promise<boolean> {
  try {
    const webllm = await import("@mlc-ai/web-llm");
    return await webllm.hasModelInCache(model);
  } catch {
    return false;
  }
}

// ── engine (one per page session, kept across chats) ─────────────────────────
let engine: MLCEngineInterface | null = null;
let engineModel = "";

export async function loadWebLLM(model: string, onProgress: (p: number, text: string) => void): Promise<void> {
  if (engine && engineModel === model) return;
  const webllm = await import("@mlc-ai/web-llm");
  if (engine) {
    engine.setInitProgressCallback((r) => onProgress(r.progress, r.text));
    await engine.reload(model);
  } else {
    engine = await webllm.CreateMLCEngine(model, {
      initProgressCallback: (r) => onProgress(r.progress, r.text),
    });
  }
  engineModel = model;
}

export interface Msg {
  role: "system" | "user" | "assistant";
  content: string;
}

function stripThink(s: string): string {
  return s.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trimStart();
}

/** Streams a reply; onText gets the full text so far. Resolves with the final text. */
export async function chat(s: AiSettings, messages: Msg[], onText: (t: string) => void, maxTokens = 220, temperature = 0.4): Promise<string> {
  const msgs = messages;
  let out = "";
  if (s.backend === "webllm") {
    if (!engine) throw new Error("model not loaded");
    const stream = await engine.chat.completions.create({
      messages: msgs,
      stream: true,
      temperature,
      max_tokens: maxTokens,
      extra_body: { enable_thinking: false },
    });
    for await (const chunk of stream) {
      out += chunk.choices[0]?.delta?.content ?? "";
      onText(stripThink(out));
    }
    return stripThink(out);
  }
  if (s.backend === "gemini") return geminiChat(s, msgs, onText, temperature);
  // Ollama (OpenAI-compatible streaming)
  const res = await fetch(`${s.ollamaUrl.replace(/\/$/, "")}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: s.ollamaModel, messages: msgs, stream: true, temperature, max_tokens: maxTokens }),
  });
  if (!res.ok || !res.body) throw new Error(`Ollama ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      const d = line.replace(/^data:\s*/, "").trim();
      if (!d || d === "[DONE]") continue;
      try {
        out += JSON.parse(d).choices?.[0]?.delta?.content ?? "";
        onText(stripThink(out));
      } catch {
        /* partial line */
      }
    }
  }
  return stripThink(out);
}

// ── Gemini (native REST, streaming SSE) ──────────────────────────────────────
const GEMINI = "https://generativelanguage.googleapis.com/v1beta";

export class GeminiError extends Error {
  status: number;
  constructor(msg: string, status: number) {
    super(msg);
    this.status = status;
  }
}

async function geminiFetch(url: string, key: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", "x-goog-api-key": key, ...(init?.headers ?? {}) } });
  if (!res.ok) {
    let msg = `${res.status}`;
    try {
      msg = (await res.json())?.error?.message ?? msg;
    } catch {
      /* ignore */
    }
    throw new GeminiError(msg, res.status);
  }
  return res;
}

/** Text chat models usable with this key (newest first). */
export async function listGeminiModels(key: string): Promise<string[]> {
  const res = await geminiFetch(`${GEMINI}/models?pageSize=200`, key);
  const j = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  return (j.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((n) => /^gemini-.*flash/.test(n) && !/(image|tts|audio|live|embed|robotics|computer|exp-)/.test(n))
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
}

/** Best first: stable before preview, full Flash before Flash-Lite, newer before older. */
/**
 * Tested with a real free-tier key (2026-12-10): these answer in ~1–2 s.
 * The full Flash models (3.5–3.8, flash-latest) hang for 40 s+ and the omni models have quota 0.
 */
const GEMINI_PREFERRED = ["gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"];

export function rankGeminiModels(models: string[]): string[] {
  const pref = (n: string) => {
    const i = GEMINI_PREFERRED.indexOf(n);
    return i < 0 ? 99 : i;
  };
  // then: lite before full (lite answers fast on the free tier), non-omni first, newer first
  const score = (n: string) => (n.includes("lite") ? 2 : 0) + (n.includes("omni") ? 0 : 1);
  return [...models].sort((a, b) => pref(a) - pref(b) || score(b) - score(a) || b.localeCompare(a, undefined, { numeric: true }));
}

export function pickGeminiModel(models: string[]): string {
  return rankGeminiModels(models)[0] ?? "";
}

/** Order models for trying: current first, then the rest best-first. */
function geminiCandidates(s: AiSettings): string[] {
  // the page may still hold settings from before setup saved the model list → fall back to storage
  const saved = loadAiSettings();
  const cur = s.geminiModel || saved.geminiModel;
  const all = s.geminiModels.length ? s.geminiModels : saved.geminiModels;
  // at most 4 tries so a run of hanging models can't block the chat for minutes
  return [cur, ...rankGeminiModels(all.filter((m) => m !== cur))].filter(Boolean).slice(0, 4);
}

/** A model whose free quota is 0 / used up answers 429 → try the next model and remember the one that works. */
async function geminiChat(s: AiSettings, msgs: Msg[], onText: (t: string) => void, temperature: number): Promise<string> {
  let last: unknown = null;
  for (const model of geminiCandidates(s)) {
    try {
      const out = await geminiChatOnce(s, model, msgs, onText, temperature);
      if (model !== s.geminiModel) {
        s.geminiModel = model;
        saveAiSettings({ ...loadAiSettings(), geminiModel: model });
      }
      return out;
    } catch (e) {
      // quota 0 / gone / hanging / overloaded ("high demand" = 503) → next model
      if (!(e instanceof GeminiError) || ![429, 404, 408, 500, 502, 503, 504].includes(e.status)) throw e;
      last = e;
    }
  }
  throw last ?? new Error("no Gemini model");
}

const GEMINI_TIMEOUT_MS = 15_000;
/** models that rejected thinkingConfig (don't send it again) */
const thinkingRequired = new Set<string>();

/** One non-streaming request (replies are short; simpler and can't hang half-way). */
async function geminiChatOnce(s: AiSettings, model: string, msgs: Msg[], onText: (t: string) => void, temperature: number): Promise<string> {
  const system = msgs.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = msgs
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const send = async (noThinking: boolean) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), GEMINI_TIMEOUT_MS);
    try {
      const res = await geminiFetch(`${GEMINI}/models/${model}:generateContent`, s.geminiKey, {
        method: "POST",
        signal: ctrl.signal,
        body: JSON.stringify({
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents,
          // thinking makes replies slow and can eat the whole output budget → turn it off where allowed
          generationConfig: { temperature, maxOutputTokens: 4096, ...(noThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}) },
        }),
      });
      return (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
        promptFeedback?: { blockReason?: string };
      };
    } catch (e) {
      if ((e as Error).name === "AbortError") throw new GeminiError(`Gemini（${model}）超過 15 秒沒有回應`, 408);
      throw e;
    } finally {
      clearTimeout(timer);
    }
  };
  let j;
  try {
    j = await send(!thinkingRequired.has(model));
  } catch (e) {
    // models where thinking can't be turned off answer 400 (often just "invalid argument") → retry without it
    if (e instanceof GeminiError && e.status === 400 && !thinkingRequired.has(model)) {
      thinkingRequired.add(model);
      j = await send(false);
    } else throw e;
  }
  const c = j.candidates?.[0];
  const out = stripThink((c?.content?.parts ?? []).filter((p) => p.text && !p.thought).map((p) => p.text).join(""));
  if (!out.trim()) throw new Error(`Gemini（${model}）沒有回傳文字（${c?.finishReason ?? j.promptFeedback?.blockReason ?? "原因不明"}），請再試一次`);
  onText(out);
  return out;
}

export async function pingOllama(url: string): Promise<string[]> {
  const res = await fetch(`${url.replace(/\/$/, "")}/api/tags`);
  if (!res.ok) throw new Error(String(res.status));
  const j = (await res.json()) as { models?: { name: string }[] };
  return (j.models ?? []).map((m) => m.name);
}

// ── prompt + reply format ────────────────────────────────────────────────────
export interface ChatTopic {
  lang: "ja" | "de";
  title: string;
  situation: string;
  aiRole: string;
  myRole: string;
  tasks: string[];
  casual?: boolean;
  /** warm-up phrases the learner just practised — the AI gives chances to use them */
  targets?: string[];
  /** extra instructions (e.g. the teacher's memory of the learner) */
  extra?: string;
}

/** Per-session variety (Gemini only): a personality for the AI's role and one hidden surprise. */
export interface ChatFlavor {
  persona: { zh: string; en: string };
  twist: string;
}

const PERSONAS: ChatFlavor["persona"][] = [
  { zh: "很熱情、很愛聊天", en: "very warm and chatty, likes small talk" },
  { zh: "很忙很趕，講話簡短", en: "very busy and in a hurry, answers briefly and moves things along" },
  { zh: "很愛推薦、推銷", en: "loves recommending things and tries to upsell a little" },
  { zh: "有點害羞、很客氣", en: "a bit shy and extra polite" },
  { zh: "新來的，偶爾會搞混", en: "new at this, sometimes a little confused and double-checks things" },
  { zh: "開朗、愛開小玩笑", en: "cheerful and makes small jokes" },
  { zh: "冷靜、很專業", en: "calm, efficient and very professional" },
];

const TWISTS = [
  "something the learner wants (or the usual / most popular choice) is sold out, unavailable or not possible today, so they must choose another option",
  "it is crowded or there is a wait / delay, and you ask the learner how they want to handle it",
  "there is a special offer, campaign or limited item today that you mention",
  "you misunderstand ONE thing the learner says (e.g. a number or item), so they have to correct you",
  "a small problem happens (wrong item, price or detail, a mix-up) that the two of you sort out",
  "you need one extra piece of information from the learner (name, size, time, a choice between options)",
  "you ask the learner one friendly personal question that fits the scene (where they are from, why they came, etc.)",
];

export function rollFlavor(): ChatFlavor {
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  return { persona: pick(PERSONAS), twist: pick(TWISTS) };
}

export function systemPrompt(t: ChatTopic, withFix = false, flavor?: ChatFlavor): string {
  const ja = t.lang === "ja";
  const L = ja ? "Japanese" : "German";
  const level = ja ? "JLPT N4 (simple words, short sentences)" : "CEFR A2 (simple words, short sentences)";
  const style = ja ? (t.casual ? "casual speech (タメ口)" : "polite です・ます form") : t.casual ? "du" : "Sie";
  return `You are a friendly ${L} conversation partner for a Taiwanese learner. Role-play this scene and speak ONLY ${L} in the conversation.
Scene: ${t.situation}
YOU are: ${t.aiRole}. Speak only as this person.
The LEARNER is: ${t.myRole}. Never speak the learner's lines.
${t.tasks.length ? `The learner wants to practise: ${t.tasks.join("; ")}` : ""}
${t.targets?.length ? `The learner just practised these key phrases: ${t.targets.map((x) => `「${x}」`).join(" ")}. Steer the conversation so they get natural chances to use them (don't say them for the learner).\n` : ""}${t.extra ?? ""}Rules: level ${level}, ${style}. Say only 1-2 short sentences per turn and ask one question at a time. Stay in the scene.
${
    flavor
      ? `Your personality this time: ${flavor.persona.en}. Let it show in how you talk.
Surprise for this conversation (do NOT tell the learner in advance; bring it up naturally within your first 2-4 turns): ${flavor.twist}.
Vary your wording and questions — don't use the most predictable textbook lines every time.
`
      : ""
  }${
    withFix
      ? `If the learner writes in CHINESE (e.g. asking how to say something in ${L}), they don't know how to say it yet: do NOT continue the scene as if they had said it. In the ${ja ? "JA" : "DE"} line only encourage them to try saying it (e.g. ${ja ? "「どうぞ、言ってみてください！」" : "„Probieren Sie es ruhig!“"}), and in the FIX line teach the sentence (see below).
`
      : ""
  }
${
    ja && withFix
      ? `READINGS: right after EVERY word that contains kanji, write its reading in hiragana inside 《》, in the ${"JA"} line and in the Japanese sentence of the FIX line. Example: 今日《きょう》は天気《てんき》がいいですね。お名前《なまえ》は？ Never put 《》 after kana-only words, and never in the ZH line.
`
      : ""
  }ALWAYS answer in exactly this format (${withFix ? 3 : 2} lines):
${ja ? "JA" : "DE"}: <your reply in ${L}>
ZH: <the same reply translated into Traditional Chinese>${
    withFix
      ? `
FIX: <check the learner's LAST message only. If it has a real ${L} grammar/word mistake, write: corrected natural sentence（short explanation in Traditional Chinese）. Natural short answers like "ラーメンを一つ" are fine. If it is fine, or there is no learner message yet, write just: OK (never repeat a correct sentence as a "correction" or praise it here). If the learner's last message is in Chinese, write: SAY: <the natural ${L} sentence they can say in this scene>（short explanation in Traditional Chinese, e.g. key words）>`
      : ""
  }`;
}

export interface Parsed {
  /** plain text (no reading markup) */
  text: string;
  /** text with 漢字《かな》 markup, if the model added it */
  marked: string;
  zh: string;
  /** only with systemPrompt(…, true): "" = fine / absent */
  fix: string;
}

/** Parses the 3-line format; tolerant of partial (streaming) and off-format output. */
export function parseReply(raw: string, lang: "ja" | "de"): Parsed {
  const tag = lang === "ja" ? "JA" : "DE";
  const get = (k: string, next: string[]) => {
    const m = raw.match(new RegExp(`${k}\\s*[:：]\\s*([\\s\\S]*?)(?=\\n\\s*(?:${next.join("|")})\\s*[:：]|$)`, "i"));
    return m ? m[1].trim() : "";
  };
  let text = get(tag, ["ZH", "FIX"]);
  const zh = get("ZH", ["FIX", tag]);
  if (!text && !/^\s*(ZH|FIX)\s*[:：]/i.test(raw)) text = raw.replace(/\n\s*(ZH|FIX)\s*[:：][\s\S]*$/i, "").trim();
  text = text.replace(/^["「]|["」]$/g, "");
  let fix = get("FIX", [tag, "ZH"]);
  if (/^(OK|NONE|なし|無|没有|沒有)\b/i.test(fix) || fix === "-") fix = "";
  return { text: stripRuby(text), marked: text, zh: stripRuby(zh), fix };
}

/** Separate single-task call: small models correct far better when that is the only job. */
export function correctionMessages(lang: "ja" | "de", sentence: string): Msg[] {
  const L = lang === "ja" ? "Japanese" : "German";
  const ex =
    lang === "ja"
      ? "Input: 昨日は友達と映画を見ます。\nOutput: 昨日は友達と映画を見ました。（過去的事要用過去式 ました）\nInput: カードで払えますか。\nOutput: OK\nInput: ラーメンを一つ\nOutput: OK\nInput: ビールを二つをください。\nOutput: ビールを二つください。（數量詞前面不用再加を）"
      : "Input: Ich habe gestern ins Kino gegangen.\nOutput: Ich bin gestern ins Kino gegangen.（gehen 的完成式用 sein）\nInput: Kann ich mit Karte zahlen?\nOutput: OK\nInput: Ein Bier, bitte.\nOutput: OK";
  return [
    {
      role: "system",
      content: `You are a strict ${L} teacher. Check ONE sentence written by a learner. If it is correct and natural, output exactly: OK
Short spoken answers and fragments that are natural in a conversation (like ordering "ラーメンを一つ" or "Ein Bier, bitte") are correct — do NOT turn them into longer sentences. Only fix real grammar or word mistakes.
Otherwise output one line: the corrected natural ${L} sentence, then a short explanation in Traditional Chinese in full-width brackets（）. No other text.
${ex}`,
    },
    { role: "user", content: `Input: ${sentence}\nOutput:` },
  ];
}

/** Returns "" when the sentence is fine. */
/** Drop the 《reading》 markup (for speech, saving, comparing). */
export function stripRuby(s: string): string {
  return s.replace(/《[^》]*》/g, "");
}

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 漢字《かんじ》 → <ruby>漢字<rt>かんじ</rt></ruby>; the base is the kanji run right before 《. null if no markup. */
export function rubyFromMarkup(s: string): string | null {
  if (!s.includes("《")) return null;
  let out = "";
  const re = /([\u3400-\u9fff\uf900-\ufaff々〆ヶ]+)《([^》]*)》/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    out += escHtml(stripRuby(s.slice(last, m.index))); // stray 《》 after kana-only words
    out += `<ruby>${escHtml(m[1])}<rt>${escHtml(m[2])}</rt></ruby>`;
    last = (m.index ?? 0) + m[0].length;
  }
  out += escHtml(stripRuby(s.slice(last)));
  return out;
}

/** Learner wrote Chinese (CJK without kana) instead of the target language. */
export function isChinese(text: string, lang: "ja" | "de"): boolean {
  if (!/[\u4e00-\u9fff]/.test(text)) return false;
  return lang === "de" || !/[\u3040-\u30ff]/.test(text);
}

export function cleanCorrection(raw: string, sentence: string): string {
  const t = raw
    .replace(/<[^>]+>/g, "")
    .replace(/^\s*Output\s*[:：]\s*/i, "")
    .split("\n")[0]
    .trim();
  if (!t || /^(OK|correct|正確|なし|NONE)\b/i.test(t)) return "";
  const corrected = stripRuby(t.replace(/[（(][\s\S]*$/, "")).trim();
  const norm = (x: string) => stripRuby(x).normalize("NFKC").replace(/[\s\p{P}\p{S}]/gu, "");
  const c = norm(corrected);
  const s = norm(sentence);
  if (!c || c === s) return ""; // "fixed" to the same sentence → ignore
  if (s.includes(c)) return ""; // only dropped part of a correct message
  const why = t.slice(t.search(/[（(]/) >>> 0);
  // explanation only praises ("非常完美、很自然") without pointing out a change
  if (/[（(]/.test(t) && /(完美|很自然|正確|沒有問題|很好|很棒|沒問題)/.test(why) && !/(改|應該|不是|不用|而是|錯|少了|多了|→)/.test(why)) return "";
  return t;
}

/** Hidden first user turn that makes the AI open the scene in its own role. */
export function startMessage(t: ChatTopic): string {
  return `Start the conversation now: say your first line as ${t.aiRole}, speaking to the learner (${t.myRole}).`;
}

export function hintPrompt(t: ChatTopic): string {
  const L = t.lang === "ja" ? "Japanese" : "German";
  return `Pause the role-play. You are now a teacher helping the learner (${t.myRole}). Write 2 different short ${L} sentences the learner could say to answer YOUR last line above${t.tasks.length ? ` and move toward these goals: ${t.tasks.join("; ")}` : ""}.
Output exactly 2 lines, each in the form: ${L} sentence｜Traditional Chinese translation
No greetings, no other text.`;
}

/** Hints come back either as "sentence｜中文" lines or as JA:/ZH: pairs — accept both. */
export function parseHints(raw: string, lang: "ja" | "de"): { text: string; zh: string }[] {
  const tag = lang === "ja" ? "JA" : "DE";
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const out: { text: string; zh: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].replace(/^\s*[-*\d.、)]+\s*/, "");
    const m = l.match(new RegExp(`^${tag}\\s*[:：]\\s*(.+)$`, "i"));
    if (m) {
      const next = lines[i + 1]?.match(/^ZH\s*[:：]\s*(.+)$/i);
      const [a, b] = m[1].split(/[｜|]/);
      out.push({ text: a.trim(), zh: (next?.[1] ?? b ?? "").trim() });
      if (next) i++;
    } else if (/[｜|]/.test(l) && !/^ZH\s*[:：]/i.test(l)) {
      const [a, b] = l.split(/[｜|]/);
      out.push({ text: a.trim(), zh: (b ?? "").trim() });
    }
  }
  return out.filter((h) => h.text).slice(0, 3);
}
