/**
 * 筆記整理：the user's own study notes (from photos/videos of their notebook).
 * One file per batch in data/notes/*.json — to append new notes, add a new file
 * (never rewrite old batches; item ids are permanent).
 */
export type NoteLang = "ja" | "de";

export interface NoteItem {
  id: string;
  /** Japanese / German word, phrase or sentence (as written in the notebook) */
  text: string;
  /** reading: hiragana for Japanese, optional */
  reading?: string;
  zh: string;
  /** extra explanation: usage, nuance, conjugation, comparison… */
  note?: string;
  /** example sentence + translation */
  ex?: string;
  exZh?: string;
  /** short category label, e.g. 單字 / 文法 / 句型 / 片語 */
  tag?: string;
}

export interface NoteBatch {
  id: string;
  /** YYYY-MM-DD the note was added */
  date: string;
  lang: NoteLang;
  title: string;
  /** e.g. "筆記影片 2026-12-05" */
  source?: string;
  /** optional position among batches of the same date (lower = higher on the page),
   *  e.g. episodes of a YouTube playlist so 第1集 comes first */
  order?: number;
  items: NoteItem[];
}

const files = import.meta.glob<NoteBatch>("../../data/notes/*.json", { eager: true, import: "default" });

/** Newest batch first; same date → `order` ascending (batches with order first), then id descending. */
export const NOTE_BATCHES: NoteBatch[] = Object.values(files).sort(
  (a, b) => b.date.localeCompare(a.date) || (a.order ?? 1e9) - (b.order ?? 1e9) || b.id.localeCompare(a.id),
);

export function notesFor(lang: NoteLang): NoteBatch[] {
  return NOTE_BATCHES.filter((b) => b.lang === lang);
}

// ── ⭐ stars: items the user still finds hard, for extra review ───────────────
const STAR_KEY = "jp-learner:note-stars";

export function loadNoteStars(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STAR_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

export function toggleNoteStar(id: string): Set<string> {
  const s = loadNoteStars();
  if (s.has(id)) s.delete(id);
  else s.add(id);
  try {
    localStorage.setItem(STAR_KEY, JSON.stringify([...s]));
  } catch {
    /* ignore */
  }
  return s;
}
