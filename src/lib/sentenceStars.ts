/**
 * ⭐ on every sentence (the ☆ next to each 🔊, user request 2026-12-12): starred lines are
 * stored by language + plain text in `jp-learner:sentence-stars` and reviewed via
 * /stars and drill topic `star-{lang}`.
 */
import type { SpeechLang } from "./speech";

export const SENT_STAR_KEY = "jp-learner:sentence-stars";
export const SENT_STAR_EVENT = "jp-learner:sentence-stars";

export interface StarredSentence {
  lang: SpeechLang;
  text: string;
  at: number;
}

/** strip furigana markup / grammar markers so the same sentence always has the same key */
export const plainSentence = (t: string) => t.replace(/《[^》]*》/g, "").replace(/[【】{}|]/g, "").trim();
const key = (lang: string, text: string) => `${lang}|${plainSentence(text)}`;

export function loadSentenceStars(): StarredSentence[] {
  try {
    const v = JSON.parse(localStorage.getItem(SENT_STAR_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function isSentenceStarred(lang: SpeechLang, text: string): boolean {
  const k = key(lang, text);
  return loadSentenceStars().some((s) => key(s.lang, s.text) === k);
}

export function toggleSentenceStar(lang: SpeechLang, text: string): boolean {
  const k = key(lang, text);
  const all = loadSentenceStars();
  const has = all.some((s) => key(s.lang, s.text) === k);
  const next = has ? all.filter((s) => key(s.lang, s.text) !== k) : [{ lang, text: plainSentence(text), at: Date.now() }, ...all];
  try {
    localStorage.setItem(SENT_STAR_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(SENT_STAR_EVENT));
  return !has;
}

/** stable drill id for a starred sentence */
export function starSentenceId(lang: string, text: string): string {
  let h = 0;
  for (const c of key(lang, text)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return `star-${lang}-${(h >>> 0).toString(36)}`;
}
