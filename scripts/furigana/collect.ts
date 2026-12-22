/**
 * Lists Japanese sentences that need furigana → scripts/furigana/texts.json.
 *   npm run furigana   (collect + generate with fugashi/unidic-lite, merges into src/lib/furigana-map.json)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getDrillLevels } from "../../src/data/drill";
import { notesFor } from "../../src/data/notes";
import { SPEAKING_SCENARIOS } from "../../src/data/speakingScenarios";
import { CASE_ITEMS, DUO_WORDS, POLITE_ITEMS, jaText } from "../../src/data/duo";

const lessons = import.meta.glob<{ examples: { ja: string }[] }[]>("../../data/grammar-lessons/*.json", { eager: true, import: "default" });

const texts = new Set<string>();
for (const l of getDrillLevels("ja")) for (const t of l.topics) for (const s of t.sentences) texts.add(s.text);
for (const f of Object.values(lessons)) for (const g of f) for (const e of g.examples) texts.add(e.ja);

for (const b of notesFor("ja")) for (const it of b.items) {
  texts.add(it.text);
  if (it.ex) texts.add(it.ex);
}

for (const sc of SPEAKING_SCENARIOS) for (const p of sc.phrases) texts.add(p.text);

// 🇯🇵🇩🇪 雙語同步 (whole sentences + each block, which is shown on its own)
for (const it of CASE_ITEMS) {
  texts.add(jaText(it.ja));
  for (const [t] of it.ja) texts.add(t);
}
for (const p of POLITE_ITEMS) {
  texts.add(p.casual);
  texts.add(p.polite);
}
for (const w of DUO_WORDS) texts.add(w.ja);

// Everything that has a recording gets an exact furigana entry, so the reading shown and the
// voice (scripts/ja-audio/collect.ts reads this map) come from the same analysis.
const JOBS = "scripts/ja-audio/jobs.json";
if (existsSync(JOBS)) for (const j of JSON.parse(readFileSync(JOBS, "utf8")) as { src?: string; j?: boolean }[]) if (j.src && !j.j) texts.add(j.src);

// Vocab cards: the word's own hiragana is the reading to show (and to speak)
const vocab = import.meta.glob<{ data: { japanese: string; hiragana: string }[] }>("../../data/n*_vocab.json", { eager: true, import: "default" });
const readings: Record<string, string> = {};
for (const f of Object.values(vocab)) for (const it of f.data) if (it.japanese && /^[぀-ゟ゠-ヿー]+$/.test(it.hiragana ?? "")) readings[it.japanese] = it.hiragana;
writeFileSync("scripts/furigana/readings.json", JSON.stringify(readings));

writeFileSync("scripts/furigana/texts.json", JSON.stringify([...texts]));
console.log(`${texts.size} Japanese sentences`);
