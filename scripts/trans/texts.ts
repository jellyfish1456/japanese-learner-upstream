/** Every sentence / word on the site that has a D or J button: text → 中文, for scripts/trans and trans.test.ts. */
import { CASE_ITEMS, DUO_WORDS, FALSE_FRIENDS, POLITE_ITEMS, deText, jaText } from "../../src/data/duo";
import { getDrillLevels } from "../../src/data/drill";
import { DRAMA_CLIPS } from "../../src/data/drama";
import { getGermanDialogues } from "../../src/data/germanDialogues";
import { getGermanLessons } from "../../src/data/germanGrammar";
import { GRAMMAR_TABLES } from "../../src/data/germanTables";
import { TRAVEL } from "../../src/data/germanTravel";
import { getGermanVocab, nounLabel } from "../../src/data/germanVocab";
import { EXAMS } from "../../src/data/goethe";
import { notesFor } from "../../src/data/notes";
import { SCENES } from "../../src/data/scenePhrases";
import { VERB_GROUPS } from "../../src/data/verbConjugation";
import { transKey } from "../../src/lib/trans";

type Lang = "ja" | "de";
/* eslint-disable @typescript-eslint/no-explicit-any */
export function collectTexts(): Record<Lang, Map<string, { text: string; zh: string }>> {
  const seen = { ja: new Map(), de: new Map() } as Record<Lang, Map<string, { text: string; zh: string }>>;
  const add = (l: Lang, text: string | undefined, zh = "") => {
    const k = text && transKey(l, text);
    if (k && !seen[l].has(k)) seen[l].set(k, { text: text.replace(/\|/g, ""), zh });
  };
  for (const l of ["ja", "de"] as const) {
    for (const lv of getDrillLevels(l)) for (const t of lv.topics) for (const s of t.sentences) add(l, s.text, s.zh);
    for (const b of notesFor(l)) for (const i of b.items) { add(l, i.text, i.zh); add(l, i.ex, i.exZh); }
  }
  const walk = (v: any, l: Lang, key: string, zh: string) => {
    if (Array.isArray(v)) v.forEach((x) => walk(x, l, key, zh));
    else if (v && typeof v === "object") {
      if (typeof v[key] === "string") add(l, v[key], typeof v[zh] === "string" ? v[zh] : "");
      Object.values(v).forEach((x) => walk(x, l, key, zh));
    }
  };
  const files = import.meta.glob<any>("../../data/**/*.json", { eager: true, import: "default" });
  for (const [p, d] of Object.entries(files)) {
    if (/data\/n\d_vocab/.test(p)) {
      for (const i of d.data) {
        add("ja", i.japanese, i.simple_chinese);
        add("ja", i.full_explanation?.match(/例[：:]\s*(.+)/)?.[1], i.example_chinese); // as LearnCard shows it
      }
    } else if (/data\/grammar-n\d/.test(p))
      for (const i of d.data) {
        for (const e of i.examples ?? []) add("ja", e.sentence, e.translation ?? e.chinese);
        for (const g of i.similar_grammar ?? []) add("ja", g.example);
        add("ja", i.japanese, i.simple_chinese);
      }
    else if (/grammar-lessons/.test(p) && !/german/.test(p)) for (const g of d) for (const e of g.examples) add("ja", e.ja, e.zh);
    else if (/data\/dialogues/.test(p)) walk(d, "ja", "japanese", "chinese");
    else if (/german\/verbs/.test(p)) for (const v of d.verbs) add("de", v.inf, v.zh);
  }
  for (const g of VERB_GROUPS) {
    for (const v of g.commonVerbs) add("ja", v.dictionary, v.chinese);
    for (const r of g.conjugationRules) add("ja", r.forms.dict);
  }
  for (const l of ["A1", "A2", "B1"]) {
    for (const w of getGermanVocab(l)) { add("de", nounLabel(w), w.zh); add("de", w.ex, w.exZh); }
    for (const d of getGermanDialogues(l)) for (const x of d.lines) add("de", x.de, x.zh);
    for (const g of getGermanLessons(l)) for (const e of g.examples) add("de", e.de, e.zh);
  }
  for (const t of GRAMMAR_TABLES) for (const e of t.examples ?? []) add("de", e.de, e.zh);
  walk(TRAVEL, "de", "de", "zh");
  for (const e of EXAMS) {
    walk([e.speaking, e.writing], "de", "de", "zh");
    for (const w of e.writing as any[]) add("de", w.model, w.modelZh);
    for (const t of e.teile) for (const it of t.items) for (const x of it.script ?? []) add("de", x.text);
  }
  for (const c of DRAMA_CLIPS) for (const [ja, zh] of c.words) add("ja", ja, zh);
  for (const s of SCENES) for (const p of s.phrases) { add("ja", p.ja, p.zh); add("de", p.de, p.zh); }
  for (const c of CASE_ITEMS) { add("ja", jaText(c.ja)); add("de", deText(c.de)); }
  for (const w of DUO_WORDS) { add("ja", w.ja); add("de", w.de); }
  for (const f of FALSE_FRIENDS) { add("de", f.de, f.deMean); add("ja", f.ja, f.jaMean); }
  for (const p of POLITE_ITEMS) { add("de", p.du, p.zh); add("de", p.sie, p.zh); add("ja", p.casual, p.zh); add("ja", p.polite, p.zh); }
  return seen;
}
