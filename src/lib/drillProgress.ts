const KEY = "jp-learner:drill";
const DAILY_KEY = "jp-learner:drill-daily";
const MODE_KEY = "jp-learner:drill-mode";

/** Days until next review for each Leitner box. */
const INTERVALS = [0, 1, 2, 4, 7, 15, 30];
export const MASTERED_BOX = 4;

export interface DrillCard {
  box: number;
  due: string;
  reps: number;
}

export type DrillMode = "speak" | "listen" | "order";

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Separate stores share the same Leitner logic (e.g. German vocab uses its own key). */
export const DE_VOCAB_KEY = "jp-learner:de-vocab";

export function loadDrill(key: string = KEY): Record<string, DrillCard> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function gradeCard(id: string, ok: boolean, key: string = KEY): void {
  const all = loadDrill(key);
  const prev = all[id];
  const box = ok ? Math.min((prev?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  all[id] = { box, due: addDays(INTERVALS[box]), reps: (prev?.reps ?? 0) + 1 };
  try {
    localStorage.setItem(key, JSON.stringify(all));
  } catch { /* ignore */ }
}

export function isDue(card: DrillCard | undefined, day: string): boolean {
  return !!card && card.due <= day;
}

export function loadDailyCount(): number {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    const d = raw ? JSON.parse(raw) : null;
    return d && d.date === today() ? d.count : 0;
  } catch {
    return 0;
  }
}

export function addDailyCount(n: number): void {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify({ date: today(), count: loadDailyCount() + n }));
  } catch { /* ignore */ }
}

export function loadDrillMode(): DrillMode {
  try {
    const m = localStorage.getItem(MODE_KEY);
    return m === "listen" || m === "order" ? m : "speak";
  } catch {
    return "speak";
  }
}

export function saveDrillMode(m: DrillMode): void {
  try {
    localStorage.setItem(MODE_KEY, m);
  } catch { /* ignore */ }
}
