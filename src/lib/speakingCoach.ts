/**
 * Speak/Praktika-style extras for the AI speaking partner:
 * daily goal + speaking streak, fixed AI teachers with memory, end-of-chat summary,
 * "did you use the warm-up phrases?" and a per-character pronunciation diff.
 */
import { stripRuby, type ChatTopic } from "./aiChat";

type Lang = "ja" | "de";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch { /* ignore */ }
}

// ── daily goal + streak (sentences spoken to the AI) ─────────────────────────

const DAILY_KEY = "jp-learner:speaking-daily";
const GOAL_KEY = "jp-learner:speaking-goal";

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function loadDaily(): Record<string, number> {
  return read(DAILY_KEY, {});
}

/** +1 sentence today; returns today's count. */
export function addSpokenSentence(): number {
  const all = loadDaily();
  const k = dayKey();
  all[k] = (all[k] ?? 0) + 1;
  write(DAILY_KEY, all);
  return all[k];
}

export function loadGoal(): number {
  return read(GOAL_KEY, 10);
}
export function saveGoal(n: number): void {
  write(GOAL_KEY, n);
}

/** Consecutive days with ≥1 sentence, ending today (or yesterday if today is still empty). */
export function speakingStreak(daily = loadDaily()): number {
  const d = new Date();
  if (!daily[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (daily[dayKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Monday-first current week: [{ key, label, count }] */
export function speakingWeek(daily = loadDaily()): { key: string; label: string; count: number; today: boolean }[] {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = dayKey(d);
    return { key, label: "一二三四五六日"[i], count: daily[key] ?? 0, today: key === dayKey(now) };
  });
}

// ── fixed AI teachers (free chat) with memory ────────────────────────────────

export interface Teacher {
  id: string;
  name: string;
  emoji: string;
  zh: string;
  en: string;
  casual: boolean;
}

export const TEACHERS: Record<Lang, Teacher[]> = {
  ja: [
    { id: "yui", name: "ゆい", emoji: "👩🏻", zh: "東京上班族・25 歲・開朗、愛聊美食和旅行", en: "Yui, a cheerful 25-year-old office worker in Tokyo who loves food, cafés and travel", casual: true },
    { id: "kenta", name: "けんた", emoji: "👨🏻", zh: "大阪大學生・愛開玩笑、愛運動和動漫", en: "Kenta, a funny university student from Osaka who loves sports, anime and jokes (speaks standard Japanese, maybe an occasional Kansai word)", casual: true },
    { id: "sato", name: "佐藤先生", emoji: "👩🏻‍🏫", zh: "溫柔的日語老師・講話慢、用敬語、很有耐心", en: "Sato-sensei, a gentle and very patient Japanese teacher who speaks slowly and politely", casual: false },
  ],
  de: [
    { id: "lena", name: "Lena", emoji: "👩🏼", zh: "柏林大學生・愛咖啡、音樂和旅行", en: "Lena, a friendly university student in Berlin who loves coffee, music and travelling", casual: true },
    { id: "max", name: "Max", emoji: "👨🏼", zh: "慕尼黑工程師・愛足球、登山和啤酒", en: "Max, an easy-going engineer from Munich who loves football, hiking and beer gardens", casual: true },
    { id: "weber", name: "Frau Weber", emoji: "👩🏼‍🏫", zh: "親切的德語老師・講話慢、用 Sie", en: "Frau Weber, a kind and patient German teacher who speaks slowly and uses Sie", casual: false },
  ],
};

const TEACHER_KEY = "jp-learner:ai-teacher";
const MEMORY_KEY = "jp-learner:ai-memory";

export function loadTeacher(lang: Lang): Teacher {
  const id = read<Record<string, string>>(TEACHER_KEY, {})[lang];
  return TEACHERS[lang].find((t) => t.id === id) ?? TEACHERS[lang][0];
}
export function saveTeacher(lang: Lang, id: string): void {
  write(TEACHER_KEY, { ...read<Record<string, string>>(TEACHER_KEY, {}), [lang]: id });
}

/** What the teachers remember about the learner (Traditional Chinese bullet lines). */
export function loadMemory(lang: Lang): string[] {
  return read<Record<string, string[]>>(MEMORY_KEY, {})[lang] ?? [];
}
export function saveMemory(lang: Lang, lines: string[]): void {
  write(MEMORY_KEY, { ...read<Record<string, string[]>>(MEMORY_KEY, {}), [lang]: lines.slice(0, 10) });
}

/** Extra system-prompt text: the teacher remembers previous chats. */
export function memoryPrompt(lines: string[]): string {
  if (!lines.length) return "";
  return `You have chatted with this learner before. Notes you remember about them (written in Chinese):
${lines.map((l) => `- ${l}`).join("\n")}
Greet them like someone you know, and early on naturally refer to ONE of these notes (e.g. a follow-up question). Don't list the notes.
`;
}

// ── warm-up phrases → did the learner use them in the chat? ──────────────────

function norm(s: string, lang: Lang): string[] {
  const t = stripRuby(s)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return lang === "de" ? t.split(/[^\p{L}\p{N}]+/u).filter(Boolean) : Array.from(t.replace(/[\s\p{P}\p{S}]/gu, ""));
}

function lcs(a: string[], b: string[]): number {
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = [0];
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return prev[b.length];
}

/** True if most of the phrase (≥ 60 %) shows up, in order, in one of the learner's messages. */
export function usedPhrase(phrase: string, said: string[], lang: Lang): boolean {
  const p = norm(phrase, lang);
  if (!p.length) return false;
  return said.some((s) => lcs(p, norm(s, lang)) / p.length >= 0.6);
}

// ── pronunciation: which parts of the target were heard ──────────────────────

/**
 * Splits the target into display pieces and marks each as heard (true), missed (false)
 * or punctuation (null), by aligning it with what speech recognition returned.
 */
export function markHeard(target: string, heard: string, lang: Lang): { s: string; ok: boolean | null }[] {
  const pieces = lang === "de" ? target.split(/(\s+)/).filter(Boolean) : Array.from(target);
  const keyOf = (p: string) => norm(p, lang).join(lang === "de" ? " " : "");
  const keys = pieces.map(keyOf);
  const h = norm(heard, lang);
  const t = keys.filter(Boolean);
  // LCS table → mark which target units are matched
  const n = t.length;
  const m = h.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = t[i] === h[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok: boolean[] = [];
  let i = 0;
  let j = 0;
  while (i < n) {
    if (j < m && t[i] === h[j]) {
      ok.push(true);
      i++;
      j++;
    } else if (j < m && dp[i][j + 1] >= dp[i + 1][j]) j++;
    else {
      ok.push(false);
      i++;
    }
  }
  let k = 0;
  return pieces.map((s, idx) => (keys[idx] ? { s, ok: ok[k++] } : { s, ok: null }));
}

// ── end-of-chat summary ──────────────────────────────────────────────────────

export interface SummaryAi {
  comment: string;
  phrases: { text: string; zh: string }[];
  memory: string[];
}

export function summaryPrompt(t: ChatTopic, transcript: string, memory: string[] | null): string {
  const L = t.lang === "ja" ? "Japanese" : "German";
  return `You are a ${L} teacher. Here is a role-play conversation between a Taiwanese learner and an AI (${t.aiRole}). Scene: ${t.situation}

${transcript}

Write feedback for the learner in exactly this format:
COMMENT: <2-3 short, encouraging, specific sentences in Traditional Chinese: what they did well, the one thing to improve next time. Address the learner as 你 (never 妳/您) and don't assume their gender>
PHRASE: <a useful ${L} sentence from this conversation (or a better version of something the learner tried to say) they should learn>｜<Traditional Chinese translation>
PHRASE: <…>｜<…>
PHRASE: <…>｜<…>${
    memory
      ? `
MEMORY: <one short note WRITTEN IN TRADITIONAL CHINESE (not ${L}) about the learner, worth remembering next time: name, job, interests, plans, recurring mistakes. e.g. 下個月要去大阪旅行、想吃章魚燒>
MEMORY: <…>
(Write 1-8 MEMORY lines. Merge these existing notes with what you learned today, drop outdated ones:
${memory.length ? memory.map((m) => `- ${m}`).join("\n") : "(none yet)"})`
      : ""
  }${t.lang === "ja" ? "\nIn the Japanese PHRASE sentences, write the hiragana reading in 《》 right after every word containing kanji, e.g. 食券《しょっけん》を買《か》います。" : ""}
No other text.`;
}

export function parseSummary(raw: string): SummaryAi {
  const lines = raw.split("\n").map((l) => l.trim());
  const val = (l: string, k: string) => l.replace(new RegExp(`^[-*\\s]*${k}\\s*[:：]\\s*`, "i"), "").trim();
  const comment = lines.filter((l) => /^[-*\s]*COMMENT\s*[:：]/i.test(l)).map((l) => val(l, "COMMENT")).join(" ");
  const phrases = lines
    .filter((l) => /^[-*\s]*PHRASE\s*[:：]/i.test(l))
    .map((l) => {
      const [a, b] = val(l, "PHRASE").split(/[｜|]/);
      return { text: (a ?? "").trim(), zh: (b ?? "").trim() };
    })
    .filter((p) => p.text)
    .slice(0, 4);
  const memory = lines
    .filter((l) => /^[-*\s]*MEMORY\s*[:：]/i.test(l))
    .map((l) => val(l, "MEMORY"))
    .filter(Boolean)
    .slice(0, 8);
  return { comment, phrases, memory };
}

/** Splits a FIX value: "SAY: 文《ぶん》（說明）" → say flag, marked sentence, plain sentence, explanation. */
export function splitFix(raw: string): { say: boolean; marked: string; sentence: string; why: string } {
  const say = /^SAY\s*[:：]/i.test(raw);
  const fix = raw.replace(/^SAY\s*[:：]\s*/i, "");
  const marked = fix.replace(/[（(][\s\S]*$/, "").trim();
  const why = stripRuby(fix.slice(marked.length).trim());
  return { say, marked, sentence: stripRuby(marked), why };
}

/** Passing score for read-aloud (Japanese recognition varies more, so a bit lower). */
export function passScore(lang: Lang): number {
  return lang === "ja" ? 75 : 85;
}
