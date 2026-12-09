const KEY = "jp-learner:speaking-done";

export interface SpeakingRecord {
  count: number;
  last: string;
}

export function loadSpeakingProgress(): Record<string, SpeakingRecord> {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function markSpeakingDone(id: string): Record<string, SpeakingRecord> {
  const all = loadSpeakingProgress();
  const d = new Date();
  const last = `${d.getMonth() + 1}/${d.getDate()}`;
  all[id] = { count: (all[id]?.count ?? 0) + 1, last };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* ignore */ }
  return all;
}

const OPTS_KEY = "jp-learner:speaking-opts";

export function loadSpeakingOpts<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem(OPTS_KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function saveSpeakingOpts<T>(opts: T): void {
  try {
    localStorage.setItem(OPTS_KEY, JSON.stringify(opts));
  } catch { /* ignore */ }
}

// ── ⭐ starred scenario phrases (ids = drill sentence ids `sp-{scenario}-{i}`) ──
const STAR_KEY = "jp-learner:speaking-stars";

export function loadPhraseStars(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STAR_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

export function togglePhraseStar(id: string): Set<string> {
  const s = loadPhraseStars();
  if (s.has(id)) s.delete(id);
  else s.add(id);
  try {
    localStorage.setItem(STAR_KEY, JSON.stringify([...s]));
  } catch {
    /* ignore */
  }
  return s;
}
