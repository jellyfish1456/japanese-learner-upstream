/**
 * Scheduling for the 🇯🇵🇩🇪 雙語同步 zone, built to avoid the fluency illusion:
 * - delayed retrieval: a correct answer only levels an item up if the last success was ≥ 20 h ago
 *   (answering right minutes after seeing it is working memory, not learning)
 * - metacognitive calibration: "我有把握" + wrong → ⚠️ 錯覺點 (short interval);
 *   "我用猜的" + right → no credit
 * - staggered interleaving: a new word is first learned in the anchor language; the other
 *   language unlocks 48 h later, then both are mixed
 * - interleaving: sessions mix card types and languages, never one topic in a block
 */
import { CASE_ITEMS, DUO_WORDS, FALSE_FRIENDS, POLITE_ITEMS, type CaseItem, type DuoWord, type FalseFriend, type PoliteItem } from "../data/duo";

export type DuoLang = "ja" | "de";

export interface DuoRec {
  level: number;
  due: number;
  /** last success that counted (ms) */
  lastOk?: number;
  /** first time seen (ms) */
  first: number;
  /** confident but wrong last time */
  risk?: boolean;
  seen: number;
  wrong: number;
}

export type DuoCard =
  | { key: string; kind: "case"; item: CaseItem }
  | { key: string; kind: "ff"; item: FalseFriend }
  | { key: string; kind: "polite"; item: PoliteItem; reg: "casual" | "polite" }
  | { key: string; kind: "word"; item: DuoWord; lang: DuoLang; via: "zh" | DuoLang };

export type DuoMode = "daily" | "case" | "trap" | "verb" | "ff" | "polite" | "word" | "star";

const KEY = "jp-learner:duo-srs";
const ANCHOR_KEY = "jp-learner:duo-anchor";
const HOUR = 3600_000;
const DAY = 24 * HOUR;
export const UNLOCK_MS = 48 * HOUR;
const COUNT_GAP = 20 * HOUR;
const INTERVALS = [1, 2, 4, 7, 14, 30].map((d) => d * DAY);
export const MASTER_LEVEL = 3;

export function loadDuo(): Record<string, DuoRec> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}
function saveDuo(all: Record<string, DuoRec>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

export function loadAnchor(): DuoLang {
  return localStorage.getItem(ANCHOR_KEY) === "de" ? "de" : "ja";
}
export function saveAnchor(l: DuoLang): void {
  localStorage.setItem(ANCHOR_KEY, l);
}

export type Outcome = "levelUp" | "notYet" | "guessed" | "risk" | "wrong";

/** Record an answer; returns what happened so the UI can explain it. */
export function gradeDuo(key: string, correct: boolean, confident: boolean, now = Date.now()): Outcome {
  const all = loadDuo();
  const r: DuoRec = all[key] ?? { level: 0, due: now, first: now, seen: 0, wrong: 0 };
  r.seen++;
  let out: Outcome;
  if (!correct) {
    r.wrong++;
    r.level = Math.max(0, r.level - 1);
    r.risk = confident;
    r.due = now + (confident ? 5 : 10) * 60_000;
    out = confident ? "risk" : "wrong";
  } else if (!confident) {
    r.due = now + DAY;
    out = "guessed";
  } else {
    r.risk = false;
    if (r.lastOk !== undefined && now - r.lastOk >= COUNT_GAP) {
      r.level++;
      r.lastOk = now;
      out = "levelUp";
    } else {
      if (r.lastOk === undefined) r.lastOk = now;
      out = "notYet";
    }
    r.due = now + INTERVALS[Math.min(r.level, INTERVALS.length - 1)];
  }
  all[key] = r;
  saveDuo(all);
  return out;
}

/** Is this word's language open yet (staggered interleaving)? */
export function wordUnlocked(w: DuoWord, lang: DuoLang, all = loadDuo(), anchor = loadAnchor(), now = Date.now()): boolean {
  if (lang === anchor) return true;
  const a = all[`word:${w.id}:${anchor}`];
  return !!a && now - a.first >= UNLOCK_MS;
}

function cardsFor(mode: DuoMode, all: Record<string, DuoRec>, anchor: DuoLang): DuoCard[] {
  if (mode === "star") {
    const stars = loadDuoStars();
    // starred words: both languages, ignoring the 48 h lock — the learner chose to review them
    return cardsFor("daily", all, anchor)
      .filter((c) => c.kind !== "word" && stars.has(itemKey(c.key)))
      .concat(
        DUO_WORDS.filter((w) => stars.has(`word:${w.id}`)).flatMap((w) =>
          (["ja", "de"] as DuoLang[]).map((lang) => ({ key: `word:${w.id}:${lang}`, kind: "word" as const, item: w, lang, via: "zh" as const })),
        ),
      );
  }
  const cards: DuoCard[] = [];
  if (mode === "daily" || mode === "case" || mode === "trap" || mode === "verb")
    for (const it of CASE_ITEMS) if (mode === "daily" || it.cat === mode) cards.push({ key: `case:${it.id}`, kind: "case", item: it });
  if (mode === "daily" || mode === "ff") for (const it of FALSE_FRIENDS) cards.push({ key: `ff:${it.id}`, kind: "ff", item: it });
  if (mode === "daily" || mode === "polite")
    for (const it of POLITE_ITEMS) for (const reg of ["casual", "polite"] as const) cards.push({ key: `polite:${it.id}:${reg}`, kind: "polite", item: it, reg });
  if (mode === "daily" || mode === "word")
    for (const w of DUO_WORDS)
      for (const lang of ["ja", "de"] as DuoLang[]) {
        if (!wordUnlocked(w, lang, all, anchor)) continue;
        const other: DuoLang = lang === "ja" ? "de" : "ja";
        // laddering: once both languages are open, sometimes prompt in the other language (no Chinese)
        const via = wordUnlocked(w, other, all, anchor) && Math.random() < 0.5 ? other : "zh";
        cards.push({ key: `word:${w.id}:${lang}`, kind: "word", item: w, lang, via });
      }
  return cards;
}

/** Shuffle, then spread kinds so the same kind rarely comes twice in a row. */
function interleave(cards: DuoCard[]): DuoCard[] {
  const pool = [...cards].sort(() => Math.random() - 0.5);
  const out: DuoCard[] = [];
  while (pool.length) {
    const last = out[out.length - 1];
    const i = pool.findIndex((c) => !last || c.kind !== last.kind || (c.kind === "word" && last.kind === "word" && c.lang !== last.lang));
    out.push(pool.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}

/** One new item of each kind in turn, so a daily session always mixes types. */
function roundRobin(cards: DuoCard[]): DuoCard[] {
  const groups = new Map<string, DuoCard[]>();
  for (const c of [...cards].sort(() => Math.random() - 0.5)) groups.set(c.kind, [...(groups.get(c.kind) ?? []), c]);
  const out: DuoCard[] = [];
  while ([...groups.values()].some((g) => g.length)) for (const g of groups.values()) if (g.length) out.push(g.shift()!);
  return out;
}

export function buildSession(mode: DuoMode, size = 15, now = Date.now()): DuoCard[] {
  const all = loadDuo();
  const anchor = loadAnchor();
  const cards = cardsFor(mode, all, anchor);
  // ⭐ review: every starred item (due ones first), not only what the schedule says
  if (mode === "star") return interleave([...cards].sort((a, b) => (all[a.key]?.due ?? 0) - (all[b.key]?.due ?? 0)).slice(0, 20));
  const due = cards
    .filter((c) => all[c.key] && all[c.key].due <= now)
    .sort((a, b) => Number(!!all[b.key].risk) - Number(!!all[a.key].risk) || all[a.key].due - all[b.key].due);
  const fresh = cards.filter((c) => !all[c.key]);
  const newMax = mode === "daily" ? 10 : 8;
  // daily: mix new items from every kind; modules: in data order
  const freshPick = mode === "daily" ? roundRobin(fresh).slice(0, newMax) : fresh.slice(0, newMax);
  let picked = [...due.slice(0, size), ...freshPick].slice(0, size);
  if (mode !== "daily" && picked.length < size) {
    // extra practice in a module: least-recently-due items
    const rest = cards.filter((c) => all[c.key] && !picked.includes(c)).sort((a, b) => all[a.key].due - all[b.key].due);
    picked = [...picked, ...rest].slice(0, size);
  }
  return interleave(picked);
}

export interface DuoStats {
  due: number;
  mastered: number;
  risk: number;
  locked: number;
  seen: number;
  total: number;
}

export function duoStats(now = Date.now()): DuoStats {
  const all = loadDuo();
  const anchor = loadAnchor();
  const recs = Object.values(all);
  const other: DuoLang = anchor === "ja" ? "de" : "ja";
  const total = CASE_ITEMS.length + FALSE_FRIENDS.length + POLITE_ITEMS.length * 2 + DUO_WORDS.length * 2;
  return {
    due: recs.filter((r) => r.due <= now).length,
    mastered: recs.filter((r) => r.level >= MASTER_LEVEL).length,
    risk: recs.filter((r) => r.risk).length,
    locked: DUO_WORDS.filter((w) => all[`word:${w.id}:${anchor}`] && !wordUnlocked(w, other, all, anchor, now)).length,
    seen: recs.length,
    total,
  };
}

/** Keys currently flagged as ⚠️ 錯覺點. */
export function riskKeys(): string[] {
  return Object.entries(loadDuo())
    .filter(([, r]) => r.risk)
    .map(([k]) => k);
}

/** Human label for a key (for the 錯覺點 list). */
export function keyLabel(key: string): string {
  const [kind, id, extra] = key.split(":");
  if (kind === "case") return CASE_ITEMS.find((x) => x.id === id)?.zh ?? key;
  if (kind === "ff") {
    const f = FALSE_FRIENDS.find((x) => x.id === id);
    return f ? `${f.ja} ↔ ${f.de}` : key;
  }
  if (kind === "polite") {
    const p = POLITE_ITEMS.find((x) => x.id === id);
    return p ? `${extra === "polite" ? "🙇 " : extra === "casual" ? "👫 " : ""}${p.zh}（${p.casual}／${p.du}）` : key;
  }
  const w = DUO_WORDS.find((x) => x.id === id);
  return w ? (extra ? `${w.zh} → ${extra === "ja" ? "🇯🇵" : "🇩🇪"}` : `${w.zh}：${w.ja}／${w.de}`) : key;
}

// ── ⭐ stars: item-level keys ("case:c1", "ff:f1", "polite:p1", "word:w1") ─────

const STAR_KEY = "jp-learner:duo-stars";

/** "polite:p1:casual" / "word:w1:ja" → "polite:p1" / "word:w1" */
export const itemKey = (key: string) => key.split(":").slice(0, 2).join(":");

export function loadDuoStars(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STAR_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

export function toggleDuoStar(key: string): boolean {
  const s = loadDuoStars();
  const k = itemKey(key);
  const on = !s.has(k);
  if (on) s.add(k);
  else s.delete(k);
  try {
    localStorage.setItem(STAR_KEY, JSON.stringify([...s]));
  } catch { /* ignore */ }
  window.dispatchEvent(new Event(STAR_KEY));
  return on;
}

export const DUO_STAR_EVENT = STAR_KEY;
