/**
 * Lists Japanese sentences that need furigana → scripts/furigana/texts.json.
 *   npm run furigana   (collect + generate with fugashi/unidic-lite, merges into src/lib/furigana-map.json)
 */
import { writeFileSync } from "node:fs";
import { getDrillLevels } from "../../src/data/drill";
import { notesFor } from "../../src/data/notes";
import { SPEAKING_SCENARIOS } from "../../src/data/speakingScenarios";

const lessons = import.meta.glob<{ examples: { ja: string }[] }[]>("../../data/grammar-lessons/*.json", { eager: true, import: "default" });

const texts = new Set<string>();
for (const l of getDrillLevels("ja")) for (const t of l.topics) for (const s of t.sentences) texts.add(s.text);
for (const f of Object.values(lessons)) for (const g of f) for (const e of g.examples) texts.add(e.ja);

for (const b of notesFor("ja")) for (const it of b.items) {
  texts.add(it.text);
  if (it.ex) texts.add(it.ex);
}

for (const sc of SPEAKING_SCENARIOS) for (const p of sc.phrases) texts.add(p.text);

writeFileSync("scripts/furigana/texts.json", JSON.stringify([...texts]));
console.log(`${texts.size} Japanese sentences`);
