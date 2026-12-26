/**
 * Collects every Japanese sentence/word the app can play and writes scripts/ja-audio/jobs.json
 * ([{ file, voice, text }]). Built with Vite SSR so import.meta.glob works:
 *   npm run audio:ja:collect   (then: npm run audio:ja:generate)
 * Runtime lookup is speak(text, "ja") → public/audio/ja/<jaAudioName(text)>; anything not
 * collected here falls back to the browser voice.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { getDrillLevels } from "../../src/data/drill";
import { DRAMA_CLIPS } from "../../src/data/drama";
import { kanaList } from "../../src/data/kana";
import { notesFor } from "../../src/data/notes";
import { shadowingArticles } from "../../src/data/shadowing";
import { getSpeakingScenarios } from "../../src/data/speakingIndex";
import { VERB_GROUPS } from "../../src/data/verbConjugation";
import { JA_DEFAULT_VOICE, jaAudioName, normalizeJa } from "../../src/lib/deAudio";
import deJa from "../../src/data/trans/de-ja.json";
import { CASE_ITEMS, DUO_WORDS, FALSE_FRIENDS, POLITE_ITEMS, jaText } from "../../src/data/duo";

const lessons = import.meta.glob<{ examples: { ja: string }[] }[]>("../../data/grammar-lessons/*.json", { eager: true, import: "default" });
const vocab = import.meta.glob<{ data: { japanese: string; hiragana: string; full_explanation?: string }[] }>("../../data/n*_vocab.json", { eager: true, import: "default" });
const grammar = import.meta.glob<{ data: unknown[] }>("../../data/grammar-n*.json", { eager: true, import: "default" });
const dialogues = import.meta.glob<unknown>("../../data/dialogues/*.json", { eager: true, import: "default" });

const jobs = new Map<string, { file: string; voice: string; text: string; src: string; j?: boolean }>();
const JA = /[぀-ヿ一-鿿]/;

/** What the voice actually reads: drop pattern placeholders (～, V/N/A/B slots, ＋ → ⇔) so
 *  「Vて＋すぐに」 isn't read as "から…プラス". The file name still hashes the displayed text. */
/** Chinese explanations in grammar cards 「旅行しよう【と思う】（剛想到）」: the Japanese voice read them as gibberish (found 2026-12-22). Keep in step with NOTE in scripts/furigana/generate.py. */
const NOTE = /(?<!残業|医療)（(?!＝|人・物|兄・弟|姉・妹|男性|笑|\d+分)[^）ぁ-んァ-ヶ]*[一-鿿][^）ぁ-んァ-ヶ]*）/g;

function ttsText(t: string): string {
  return t
    .replace(NOTE, "")
    .replace(/\s*(?:vs|≒|≈)\s*/g, "、")
    .replace(/[～〜~①-⑩]/g, "")
    .replace(/（\d{4}-\d{4}）/g, "")
    .replace(/(?<![A-Za-z])[VNAB][0-9１２]?(?![A-Za-z])/g, "")
    .replace(/\s*[＋+→⇒=＝⇔↔／/]\s*/g, "、")
    .replace(/^[、\s]+|[、\s]+$/g, "")
    .replace(/、{2,}/g, "、");
}

function add(text: string | undefined) {
  if (!text) return;
  const t = normalizeJa(text);
  if (!t || !JA.test(t) || t.length > 400) return;
  const say = ttsText(t);
  if (!JA.test(say)) return;
  const file = jaAudioName(t);
  if (!jobs.has(file)) jobs.set(file, { file, voice: JA_DEFAULT_VOICE, text: say, src: text });
}

/** Walk a structure and add strings under the given keys. */
function walk(v: unknown, keys: Set<string>, key = "") {
  if (typeof v === "string") {
    if (keys.has(key)) add(v);
  } else if (Array.isArray(v)) v.forEach((x) => walk(x, keys, key));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      // A wanted key holding a record (e.g. verb `forms: { te: "…" }`) → take all its values.
      if (keys.has(k) && x && typeof x === "object" && !Array.isArray(x)) Object.values(x).forEach((y) => typeof y === "string" && add(y));
      else walk(x, keys, k);
    }
}

// Drill (incl. 我的筆記 topic), grammar dictionary, notes
for (const l of getDrillLevels("ja")) for (const t of l.topics) for (const s of t.sentences) add(s.text);
for (const f of Object.values(lessons)) for (const g of f) for (const e of g.examples) add(e.ja);
for (const b of notesFor("ja")) for (const it of b.items) {
  add(it.text);
  add(it.ex);
}

// 🎥 Learn from Drama: word list (the sentences come with the drill)
for (const c of DRAMA_CLIPS) for (const [ja] of c.words) add(ja);

// 五十音
// 🇯🇵🇩🇪 雙語同步
for (const it of CASE_ITEMS) add(jaText(it.ja));
for (const f of FALSE_FRIENDS) add(f.ja);
for (const p of POLITE_ITEMS) {
  add(p.casual);
  add(p.polite);
}
for (const w of DUO_WORDS) add(w.ja);
for (const set of ["seion", "dakuon", "youon"] as const) for (const k of kanaList(set)) add(k.h);

// Vocab cards: word, reading (flashcard reverse side), example after 「例：」
for (const f of Object.values(vocab))
  for (const it of f.data) {
    add(it.japanese);
    add(it.hiragana);
    const m = it.full_explanation?.match(/例[：:]\s*(.+)/);
    if (m) add(m[1].trim());
  }

// Grammar cards: pattern, examples, similar-grammar examples
for (const f of Object.values(grammar)) walk(f.data, new Set(["japanese", "sentence", "example"]));

// Dialogues (lines + key phrases; also used by 聽力練習)
for (const f of Object.values(dialogues)) walk(f, new Set(["japanese"]));

// Shadowing / news reader, speaking scenarios, verb conjugation
for (const a of shadowingArticles) walk(a, new Set(["text"]));
walk(getSpeakingScenarios("ja"), new Set(["text"]));
walk(VERB_GROUPS, new Set(["dictionary", "forms"]));

// J button (2026-12-18): the Japanese of every German sentence, spoken from the popup without its [漢字|かな] marks
// (j: only there, so scripts/furigana/collect.ts keeps it out of the bundled map)
const others = new Set(jobs.keys());
for (const v of Object.values(deJa as Record<string, string>)) add(v.replace(/\[([^|\]]+)\|[^\]]+\]/g, "$1"));
for (const [f, j] of jobs) if (!others.has(f)) j.j = true;

// The TTS engine picks kanji readings itself. Where recordings were heard to differ from the furigana
// (scripts/ja-audio/check/), respell.json lists [regex on the displayed text, kana to send instead].
// Only misread words are listed: kana everywhere would cost the voice its natural accent.
const respell = (JSON.parse(readFileSync("scripts/ja-audio/respell.json", "utf8")) as [string, string][]).map(([p, r]) => [new RegExp(p, "g"), r] as const);
for (const j of jobs.values()) j.text = ttsText(respell.reduce((t, [p, r]) => t.replace(p, r), normalizeJa(j.src)));
const list = [...jobs.values()];
writeFileSync("scripts/ja-audio/jobs.json", JSON.stringify(list));
console.log(`${list.length} Japanese clips, ${list.reduce((n, j) => n + j.text.length, 0)} chars`);
