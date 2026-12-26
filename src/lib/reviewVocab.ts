import type { NoteBatch, NoteGroup } from "../data/notes";
import type { LoadedDataset } from "../hooks/useDatasets";
import { isVocabItem } from "../types";
import { loadReviewList } from "./storage";

/** ⭐ words marked 再次複習 on the vocab cards, shown as one group in 我的筆記 (user request 2026-12-26). */
export const REVIEW_GROUP = "再複習詞彙";
const PREFIX = "review-";

/** batch id → dataset id */
export const reviewDatasetId = (batchId: string) => batchId.slice(PREFIX.length);

export function reviewGroup(datasets: LoadedDataset[]): NoteGroup | null {
  const batches: NoteBatch[] = [];
  for (const ds of [...datasets].sort((a, b) => b.level.localeCompare(a.level))) {
    const marked = new Set(loadReviewList(ds.id));
    if (marked.size === 0) continue;
    const items = ds.data.filter(isVocabItem).filter((it) => marked.has(it.id));
    if (items.length === 0) continue;
    batches.push({
      id: PREFIX + ds.id,
      date: ds.level,
      lang: "ja",
      title: ds.name,
      items: items.map((it) => ({
        id: it.id,
        text: it.japanese,
        reading: it.hiragana && it.hiragana !== it.japanese ? it.hiragana : undefined,
        zh: it.simple_chinese,
        ex: it.full_explanation?.match(/例[：:]\s*(.+)/)?.[1].trim(),
        exZh: it.example_chinese,
      })),
    });
  }
  if (batches.length === 0) return null;
  return { key: REVIEW_GROUP, label: REVIEW_GROUP, uploaded: "", batches, count: batches.reduce((n, b) => n + b.items.length, 0) };
}
