/**
 * 📍 讀到哪裡 (user request 2026-12-15): which numbered lesson was opened last, and which were opened at all.
 * Lists are keyed `dlg-n5`, `dlg-de-a1`, `drill-ja-N5`…; stored in `jp-learner:last-read`.
 */
const KEY = "jp-learner:last-read";

interface ListRecord {
  last: string;
  read: string[];
}

function load(): Record<string, ListRecord> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

export function getReadState(list: string): { last: string | null; read: Set<string> } {
  const r = load()[list];
  return { last: r?.last ?? null, read: new Set(Array.isArray(r?.read) ? r.read : []) };
}

export function markRead(list: string, id: string): void {
  const all = load();
  const read = new Set(Array.isArray(all[list]?.read) ? all[list].read : []);
  read.add(id);
  all[list] = { last: id, read: [...read] };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}
