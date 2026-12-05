import { pickBestVoice } from "./ttsVoice";

export type SpeechLang = "ja" | "de";

export const LOCALE: Record<SpeechLang, string> = { ja: "ja-JP", de: "de-DE" };

const DE_QUALITY = ["anna", "helena", "petra", "markus", "yannick", "google", "enhanced", "premium", "natural", "neural"];

function scoreGerman(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  let s = 0;
  if (DE_QUALITY.some((k) => name.includes(k))) s += 10;
  if (!v.localService) s += 5;
  if (v.lang === "de-DE") s += 2;
  return s;
}

export function pickVoice(lang: SpeechLang): SpeechSynthesisVoice | null {
  if (lang === "ja") return pickBestVoice();
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.startsWith("de"))
    .sort((a, b) => scoreGerman(b) - scoreGerman(a));
  return voices[0] ?? null;
}

export function speak(text: string, lang: SpeechLang, rate = 0.9, onEnd?: () => void): void {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = LOCALE[lang];
  utt.rate = rate;
  const voice = pickVoice(lang);
  if (voice) utt.voice = voice;
  if (onEnd) {
    utt.onend = onEnd;
    utt.onerror = onEnd;
  }
  window.speechSynthesis.speak(utt);
}

// ── Speech recognition ───────────────────────────────────────────────────────

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canRecognize(): boolean {
  return getRecognitionCtor() !== null;
}

export interface ListenHandle {
  stop: () => void;
  result: Promise<string[]>;
}

/** Listen once; resolves with alternative transcripts (empty if nothing heard). */
export function listenOnce(lang: SpeechLang): ListenHandle {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return { stop: () => {}, result: Promise.reject(new Error("unsupported")) };
  const rec = new Ctor();
  rec.lang = LOCALE[lang];
  rec.interimResults = false;
  rec.continuous = false;
  rec.maxAlternatives = 5;
  const result = new Promise<string[]>((resolve, reject) => {
    let got: string[] = [];
    rec.onresult = (e) => {
      const first = e.results[0];
      got = first ? Array.from(first, (a) => a.transcript) : [];
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") resolve([]);
      else reject(new Error(e.error));
    };
    rec.onend = () => resolve(got);
  });
  rec.start();
  return { stop: () => rec.stop(), result };
}

// ── Scoring ──────────────────────────────────────────────────────────────────

function kataToHira(s: string): string {
  return s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

function normalize(s: string, lang: SpeechLang): string {
  let t = s.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
  if (lang === "ja") t = kataToHira(t);
  return t;
}

function levenshtein(a: string, b: string): number {
  const A = Array.from(a);
  const B = Array.from(b);
  let prev = Array.from({ length: B.length + 1 }, (_, i) => i);
  for (let i = 1; i <= A.length; i++) {
    const cur = [i];
    for (let j = 1; j <= B.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[B.length];
}

/** 0–100 similarity between what was heard and the target sentence. */
export function scoreSpeech(heard: string[], target: string, lang: SpeechLang): { score: number; best: string } {
  const t = normalize(target, lang);
  let best = { score: 0, best: heard[0] ?? "" };
  for (const h of heard) {
    const n = normalize(h, lang);
    const len = Math.max(Array.from(t).length, Array.from(n).length, 1);
    const score = Math.round((1 - levenshtein(n, t) / len) * 100);
    if (score > best.score) best = { score, best: h };
  }
  return best;
}

// ── Chunking for word-order drill ────────────────────────────────────────────

const HIRA_ONLY = /^[ぁ-ゟー]+$/;
const PUNCT_ONLY = /^[\s\p{P}]+$/u;

export function chunkSentence(text: string, lang: SpeechLang): string[] {
  if (lang === "de") return text.split(/\s+/).filter(Boolean);
  if (typeof Intl.Segmenter !== "function") return [];
  const segs = Array.from(new Intl.Segmenter("ja", { granularity: "word" }).segment(text), (s) => s.segment);
  const chunks: string[] = [];
  for (const s of segs) {
    if (!s.trim()) continue;
    if (chunks.length > 0 && (HIRA_ONLY.test(s) || PUNCT_ONLY.test(s))) chunks[chunks.length - 1] += s;
    else chunks.push(s);
  }
  return chunks;
}

/**
 * Read a multi-speaker script (German listening exams). Each speaker gets a different
 * voice when several German voices exist, otherwise a different pitch. Returns a cancel fn.
 */
export function speakScript(lines: { sp: string; text: string }[], rate = 0.9, onEnd?: () => void): () => void {
  const synth = window.speechSynthesis;
  if (!synth) {
    onEnd?.();
    return () => {};
  }
  synth.cancel();
  const voices = synth
    .getVoices()
    .filter((v) => v.lang.startsWith("de"))
    .sort((a, b) => scoreGerman(b) - scoreGerman(a));
  const speakers = [...new Set(lines.map((l) => l.sp))];
  const PITCH = [1, 0.8, 1.2, 0.9];
  let cancelled = false;
  lines.forEach((l, i) => {
    const idx = speakers.indexOf(l.sp);
    const utt = new SpeechSynthesisUtterance(l.text);
    utt.lang = "de-DE";
    utt.rate = rate;
    const v = voices.length > 1 ? voices[idx % voices.length] : voices[0];
    if (v) utt.voice = v;
    utt.pitch = voices.length > 1 && idx < voices.length ? 1 : PITCH[idx % PITCH.length];
    if (i === lines.length - 1 && onEnd) {
      utt.onend = () => !cancelled && onEnd();
      utt.onerror = () => !cancelled && onEnd();
    }
    synth.speak(utt);
  });
  return () => {
    cancelled = true;
    synth.cancel();
  };
}
