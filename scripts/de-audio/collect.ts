/**
 * Collects every German sentence the app can play and writes scripts/de-audio/jobs.json
 * ([{ file, voice, text }]). Built with Vite SSR so import.meta.glob works:
 *   npm run audio:collect   (then: npm run audio:generate)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { getDrillLevels } from "../../src/data/drill";
import { getGermanDialogues } from "../../src/data/germanDialogues";
import { GOETHE } from "../../src/data/germanGoethe";
import { getGermanLessons } from "../../src/data/germanGrammar";
import { GRAMMAR_TABLES } from "../../src/data/germanTables";
import { TRAVEL } from "../../src/data/germanTravel";
import { getGermanVocab } from "../../src/data/germanVocab";
import { EXAMS } from "../../src/data/goethe";
import { notesFor } from "../../src/data/notes";
import { audioName, DE_DEFAULT_VOICE, normalizeDe, voiceForSpeaker } from "../../src/lib/deAudio";
import jaDe from "../../src/data/trans/ja-de.json";
import { CASE_ITEMS, DUO_WORDS, FALSE_FRIENDS, POLITE_ITEMS, deText } from "../../src/data/duo";

interface Verb {
  inf: string;
  present: string[];
  partizip: string;
  aux: string;
}
const verbFiles = import.meta.glob<{ verbs: Verb[] }>("../../data/german/verbs.json", { eager: true, import: "default" });
const quizFiles = import.meta.glob<{ items: { s: string; a: string }[] }>("../../data/german/quiz/*.json", { eager: true, import: "default" });

const LEVELS = ["A1", "A2", "B1"];
const jobs = new Map<string, { file: string; voice: string; text: string }>();

function add(text: string, voice = DE_DEFAULT_VOICE) {
  const t = normalizeDe(text);
  if (!t) return;
  const file = audioName(t, voice);
  jobs.set(file, { file, voice, text: t });
}

const CJK = /[\u3000-\u9fff\uff00-\uffef]/;
const SLUG = /^[a-z0-9]+(-[a-z0-9*]+)+$/;
const CLASSY = /\b(from|to|bg|text|border|dark):?[a-z-]*-\d{2,3}\b/;
const SKIP_KEYS = new Set(["id", "emoji", "level", "kind", "gender", "color", "gradient", "route", "category", "zh", "gptRole", "module", "group"]);

/** Walk any data structure and add every string that looks like German text. */
function walk(v: unknown, key = "") {
  if (typeof v === "string") {
    if (SKIP_KEYS.has(key) || v.length > 700 || CJK.test(v) || SLUG.test(v) || CLASSY.test(v) || v.startsWith("/") || v.includes("___")) return;
    if (!/[A-Za-zÄÖÜäöüß]/.test(v)) return;
    add(v);
  } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
}

for (const l of LEVELS) {
  walk(getGermanVocab(l));
  walk(getGermanLessons(l));
  walk(getGermanDialogues(l));
}
walk(GRAMMAR_TABLES);
walk(TRAVEL);
walk(GOETHE);
walk(getDrillLevels("de"));
walk(notesFor("de").map((b) => b.items.map((i) => ({ text: i.text, ex: i.ex }))));
walk(EXAMS.map((e) => ({ teile: e.teile.map((t) => ({ shared: t.shared, items: t.items.map((i) => ({ q: i.q, text: i.text })) })), writing: e.writing, speaking: e.speaking })));

// Gender trainer: "der Tisch"
for (const l of LEVELS) for (const w of getGermanVocab(l)) if (w.article) add(`${w.article} ${w.word}`);

// Verb quiz: "du gehst", "ich bin gegangen"
const PRON = ["ich", "du", "er", "wir", "ihr", "sie"];
const SEIN = ["bin", "bist", "ist", "sind", "seid", "sind"];
const HABEN = ["habe", "hast", "hat", "haben", "habt", "haben"];
for (const f of Object.values(verbFiles))
  for (const v of f.verbs)
    v.present.forEach((form, i) => {
      if (form === "—") return;
      add(`${PRON[i]} ${form}`);
      if (v.aux === "haben" || v.aux === "sein") add(`${PRON[i]} ${(v.aux === "sein" ? SEIN : HABEN)[i]} ${v.partizip}`);
    });

// Cloze quiz: the full sentence is read after answering
for (const f of Object.values(quizFiles)) for (const it of f.items) add(it.s.replace("___", it.a));

// Multi-speaker scripts: each line in its speaker's voice
const scripts: { sp: string; text: string }[][] = [];
for (const e of EXAMS)
  for (const t of e.teile) {
    if (t.sharedAudio) scripts.push(t.sharedAudio);
    for (const it of t.items) if (it.audio) scripts.push(it.audio);
  }
// 🇯🇵🇩🇪 雙語同步
for (const it of CASE_ITEMS) add(deText(it.de));
for (const f of FALSE_FRIENDS) add(f.de);
for (const p of POLITE_ITEMS) {
  add(p.du);
  add(p.sie);
}
for (const w of DUO_WORDS) add(w.de);
for (const l of LEVELS) for (const d of getGermanDialogues(l)) scripts.push(d.lines.map((x) => ({ sp: x.speaker, text: x.de })));
for (const s of scripts) {
  const speakers = [...new Set(s.map((x) => x.sp))];
  for (const line of s) add(line.text, voiceForSpeaker(line.sp, speakers));
}

// D button (2026-12-18): the German of every Japanese sentence and word
for (const v of Object.values(jaDe as Record<string, string>)) add(v);

// Grammar notation the voice reads badly ("+ Akk." as "und a k", "be-, emp-" letter by letter),
// heard with Whisper 2026-12-21: respell.json lists [regex on the shown text, text to send instead].
// The file name stays the hash of the shown text; said.json makes generate.py re-record changed clips.
const respell = (JSON.parse(readFileSync("scripts/de-audio/respell.json", "utf8")) as [string, string][]).map(([p, r]) => [new RegExp(p, "g"), r] as const);
for (const j of jobs.values()) j.text = respell.reduce((t, [p, r]) => t.replace(p, r), j.text);

const out = [...jobs.values()];
writeFileSync("scripts/de-audio/jobs.json", JSON.stringify(out));
console.log(`${out.length} audio jobs, ${out.reduce((n, j) => n + j.text.length, 0)} chars`);
