/**
 * Collects every Japanese sentence/word the app can play and writes scripts/ja-audio/jobs.json
 * ([{ file, voice, text }]). Built with Vite SSR so import.meta.glob works:
 *   npm run audio:ja:collect   (then: npm run audio:ja:generate)
 * Runtime lookup is speak(text, "ja") → public/audio/ja/<jaAudioName(text)>; anything not
 * collected here falls back to the browser voice.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getDrillLevels } from "../../src/data/drill";
import { kanaList } from "../../src/data/kana";
import { notesFor } from "../../src/data/notes";
import { shadowingArticles } from "../../src/data/shadowing";
import { getSpeakingScenarios } from "../../src/data/speakingIndex";
import { VERB_GROUPS } from "../../src/data/verbConjugation";
import { JA_DEFAULT_VOICE, jaAudioName, normalizeJa } from "../../src/lib/deAudio";
import { CASE_ITEMS, DUO_WORDS, FALSE_FRIENDS, POLITE_ITEMS, jaText } from "../../src/data/duo";

const lessons = import.meta.glob<{ examples: { ja: string }[] }[]>("../../data/grammar-lessons/*.json", { eager: true, import: "default" });
const vocab = import.meta.glob<{ data: { japanese: string; hiragana: string; full_explanation?: string }[] }>("../../data/n*_vocab.json", { eager: true, import: "default" });
const grammar = import.meta.glob<{ data: unknown[] }>("../../data/grammar-n*.json", { eager: true, import: "default" });
const dialogues = import.meta.glob<unknown>("../../data/dialogues/*.json", { eager: true, import: "default" });

const jobs = new Map<string, { file: string; voice: string; text: string; src: string }>();
const JA = /[぀-ヿ一-鿿]/;

/** What the voice actually reads: drop pattern placeholders (～, V/N/A/B slots, ＋ → ⇔) so
 *  「Vて＋すぐに」 isn't read as "から…プラス". The file name still hashes the displayed text. */
function ttsText(t: string): string {
  return t
    .replace(/[～〜~]/g, "")
    .replace(/(?<![A-Za-z])[VNAB][0-9１２]?(?![A-Za-z])/g, "")
    .replace(/\s*[＋+→⇒=＝⇔↔／/]\s*/g, "、")
    .replace(/^[、\s]+|[、\s]+$/g, "")
    .replace(/、{2,}/g, "、");
}

/** Readings fixed by the data itself (vocab cards show their own hiragana). */
const fixedReading = new Map<string, string>();
const KANA_ONLY = /^[぀-ゟ゠-ヿー・\s]+$/;

function add(text: string | undefined, reading?: string) {
  if (!text) return;
  const t = normalizeJa(text);
  if (!t || !JA.test(t) || t.length > 400) return;
  const say = ttsText(t);
  if (!JA.test(say)) return;
  const file = jaAudioName(t);
  // only kanji words with an ambiguous reading (same rule as alignToFurigana)
  if (reading && KANA_ONLY.test(reading) && (AMBIG.test(t) || AMBIG_WORDS.has(t))) fixedReading.set(file, reading.trim());
  if (!jobs.has(file)) jobs.set(file, { file, voice: JA_DEFAULT_VOICE, text: say, src: text });
}

/**
 * Keep the voice aligned with the furigana shown on screen (user report 2026-12-13: 「一日三回」
 * showed いちにち but the voice said ついたち). The TTS engine has its own reading analyser, so
 * kanji runs whose reading is ambiguous (numbers/counters/何/日/人/月 and a few classic words) are
 * sent as the furigana's kana; everything else stays kanji so accent/segmentation stay natural.
 */
const AMBIG = /[〇一二三四五六七八九十百千万何幾日人月]/;
const AMBIG_WORDS = new Set(["今朝", "今年", "大人", "上手", "下手", "方", "上", "下", "生", "風", "中"]);
const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function alignToFurigana(html: string): { plain: string; say: string } {
  const parts: { base: string; rt?: string }[] = [];
  const re = /<ruby>([^<]*)<rt>([^<]*)<\/rt><\/ruby>/g;
  let last = 0;
  for (let m; (m = re.exec(html)); ) {
    if (m.index > last) parts.push({ base: unesc(html.slice(last, m.index)) });
    parts.push({ base: unesc(m[1]), rt: m[2] });
    last = re.lastIndex;
  }
  if (last < html.length) parts.push({ base: unesc(html.slice(last)) });
  let out = "";
  for (let i = 0; i < parts.length; ) {
    if (parts[i].rt === undefined) {
      out += parts[i++].base;
      continue;
    }
    let j = i;
    while (j < parts.length && parts[j].rt !== undefined) j++;
    const run = parts.slice(i, j);
    const base = run.map((p) => p.base).join("");
    out += AMBIG.test(base) || AMBIG_WORDS.has(base) ? run.map((p) => p.rt).join("") : base;
    i = j;
  }
  return { plain: parts.map((p) => p.base).join(""), say: out };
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
    add(it.japanese, it.hiragana);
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

const FMAP = "src/lib/furigana-map.json";
const fmap: Record<string, string> = existsSync(FMAP) ? JSON.parse(readFileSync(FMAP, "utf8")) : {};
let aligned = 0;
for (const j of jobs.values()) {
  const fixed = fixedReading.get(j.file);
  const html = fmap[j.src] ?? fmap[normalizeJa(j.src)];
  let say = j.text;
  if (fixed) say = fixed;
  else if (html) {
    const a = alignToFurigana(html);
    // only when the ruby HTML really is this text
    if (normalizeJa(a.plain) === normalizeJa(j.src)) say = ttsText(normalizeJa(a.say));
  }
  if (say !== j.text && JA.test(say)) {
    j.text = say;
    aligned++;
  }
}
console.log(`${aligned} clips read from the furigana/vocab reading`);
const list = [...jobs.values()];
writeFileSync("scripts/ja-audio/jobs.json", JSON.stringify(list));
console.log(`${list.length} Japanese clips, ${list.reduce((n, j) => n + j.text.length, 0)} chars`);
