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
  /** upload this batch belongs to (one photo/video/playlist the user sent). Batches with the
   *  same group are shown together on /notes; different uploads are never mixed. */
  group?: string;
  /** "YYYY-MM-DD HH:mm" when the upload was added; newest upload is listed first */
  uploaded?: string;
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

export interface NoteGroup {
  key: string;
  label: string;
  uploaded: string;
  batches: NoteBatch[];
  count: number;
}

// ── 💬 AI 聊天收藏: sentences saved from the AI chat, kept in localStorage ─────
const CHAT_KEY = "jp-learner:chat-notes";
export const CHAT_GROUP = "AI 聊天收藏";

interface ChatNote extends NoteItem {
  lang: NoteLang;
  at: string; // "YYYY-MM-DD HH:mm"
}

function loadChatNotes(): ChatNote[] {
  try {
    return JSON.parse(localStorage.getItem(CHAT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveChatNotes(list: ChatNote[]): void {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

function nowStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function hasChatNote(lang: NoteLang, text: string): boolean {
  return loadChatNotes().some((n) => n.lang === lang && n.text === text);
}

/** Save a sentence from the AI chat into 我的筆記 (newest first). */
export function addChatNote(lang: NoteLang, item: Omit<NoteItem, "id">): void {
  const list = loadChatNotes();
  if (list.some((n) => n.lang === lang && n.text === item.text)) return;
  list.unshift({ ...item, id: `chat-${Date.now().toString(36)}`, lang, at: nowStamp() });
  saveChatNotes(list);
}

export function removeChatNote(id: string): void {
  saveChatNotes(loadChatNotes().filter((n) => n.id !== id));
}

function chatBatch(lang: NoteLang): NoteBatch | null {
  const items = loadChatNotes().filter((n) => n.lang === lang);
  if (items.length === 0) return null;
  return {
    id: "chat",
    date: items[0].at.slice(0, 10),
    lang,
    title: CHAT_GROUP,
    group: CHAT_GROUP,
    uploaded: items[0].at,
    items: items.map((n) => ({ id: n.id, text: n.text, reading: n.reading, zh: n.zh, note: n.note, ex: n.ex, exZh: n.exZh, tag: n.tag })),
  };
}

/** Batches grouped by upload, newest upload first (includes the local AI 聊天收藏). */
export function noteGroups(lang: NoteLang): NoteGroup[] {
  const map = new Map<string, NoteGroup>();
  const cb = chatBatch(lang);
  if (cb) map.set(CHAT_GROUP, { key: CHAT_GROUP, label: CHAT_GROUP, uploaded: cb.uploaded!, batches: [cb], count: cb.items.length });
  for (const b of notesFor(lang)) {
    const key = b.group ?? b.id;
    const g = map.get(key) ?? { key, label: b.group ?? b.title, uploaded: b.uploaded ?? b.date, batches: [], count: 0 };
    g.batches.push(b);
    g.count += b.items.length;
    if ((b.uploaded ?? b.date) > g.uploaded) g.uploaded = b.uploaded ?? b.date;
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => b.uploaded.localeCompare(a.uploaded));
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
