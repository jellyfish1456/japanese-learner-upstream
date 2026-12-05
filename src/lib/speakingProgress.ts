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
