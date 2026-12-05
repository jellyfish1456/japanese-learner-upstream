const SCORE_KEY = "jp-learner:goethe-scores";
const WRITING_KEY = "jp-learner:goethe-writing";

/** Best score per Teil id, 0–100. */
export function loadScores(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SCORE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveScore(teilId: string, pct: number): void {
  const all = loadScores();
  if ((all[teilId] ?? -1) >= pct) return;
  all[teilId] = pct;
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

export function loadWriting(id: string): string {
  try {
    return (JSON.parse(localStorage.getItem(WRITING_KEY) ?? "{}") as Record<string, string>)[id] ?? "";
  } catch {
    return "";
  }
}

export function saveWriting(id: string, text: string): void {
  try {
    const all = JSON.parse(localStorage.getItem(WRITING_KEY) ?? "{}") as Record<string, string>;
    all[id] = text;
    localStorage.setItem(WRITING_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}
