/**
 * der/die/das for every noun in the German content (the ❗ button next to 🔊).
 * Vocab-card nouns come from data/german/vocab; all others from data/german/nouns.json, rows
 * "Lemma|gender|Plural|中文|extra forms": m f n pl, two letters = both in use (mf),
 * a = adjectival person noun (der/die Deutsche), an = das Gleiche, geo = place (neuter, no article).
 * Genders were checked against de.wiktionary (2026-12-17). src/lib/__tests__/germanNouns.test.ts
 * fails when new content contains a noun that is missing here.
 */
import rows from "../../data/german/nouns.json";
import { GERMAN_VOCAB_LEVELS, getGermanVocab } from "./germanVocab";
import type { Gender } from "./duoGerman";

export interface Noun {
  lemma: string;
  /** badges to show; two = both genders are used */
  genders: Gender[];
  plural?: string;
  zh: string;
  note?: string;
}

export interface NounHit extends Noun {
  /** the word as written in the sentence */
  form: string;
  isPlural: boolean;
}

const LEMMAS = new Map<string, Noun>();
const FORMS = new Map<string, Noun>();

function register(noun: Noun, code: string, extra: string[] = []) {
  if (LEMMAS.has(noun.lemma)) return;
  LEMMAS.set(noun.lemma, noun);
  const f = [...extra];
  if (code === "a") f.push(`${noun.lemma}n`, `${noun.lemma}r`);
  if (/[mn]/.test(code) && code !== "an") f.push(`${noun.lemma}s`, `${noun.lemma}es`);
  if (noun.plural) f.push(noun.plural, ...(/[ns]$/.test(noun.plural) ? [] : [`${noun.plural}n`]));
  for (const x of f) if (!FORMS.has(x)) FORMS.set(x, noun);
}

const CODE = { der: "m", die: "f", das: "n" } as const;
const EXTRA: Record<string, string[]> = { Haus: ["Hause"], Name: ["Namens"], Wort: ["Worte", "Worten"] };
for (const l of GERMAN_VOCAB_LEVELS)
  for (const w of getGermanVocab(l)) {
    if (w.kind !== "noun") continue;
    const code: Gender = w.article ? CODE[w.article] : "pl";
    register({ lemma: w.word, genders: [code], plural: w.plural || undefined, zh: w.zh }, code, EXTRA[w.word]);
  }
for (const row of rows as string[]) {
  const [lemma, code, plural, zh, extra] = row.split("|");
  const genders: Gender[] = code === "pl" ? ["pl"] : code === "a" ? ["m", "f"] : code === "an" || code === "geo" ? ["n"] : ([...code] as Gender[]);
  const note =
    code === "geo" ? "地名，平常不加冠詞" : code === "a" ? "男性用 der、女性用 die，字尾像形容詞一樣變化" : code === "an" ? "形容詞當名詞用" : genders.length > 1 ? "兩種詞性都有人用" : undefined;
  register({ lemma, genders, plural: plural || undefined, zh, note }, code, extra?.split(","));
}

/** endings that (nearly) always decide the gender — only for words not in the tables (AI chat) */
const ENDINGS: [RegExp, Gender][] = [
  [/(ung|heit|keit|schaft|tion|tät)(en)?$/, "f"],
  [/(chen|lein)$/, "n"],
  [/ismus$/, "m"],
];

/** words of the content that are capitalised but are not nouns to learn (people, brands, letters, polite Sie/Ihr) */
export const NOT_NOUNS = new Set(
  ("Sie Ihr Damals Mittags Abends Morgens Montags Dienstags Mittwochs Donnerstags Freitags Samstags Sonntags Ihre Ihrem Ihren Ihrer Ihres Ihnen Ich Mo Di Mi Do Fr Sa So A B C M U II LH C-H-E-N Dr Vom Vor Mit Was Wie Wann Warum Heute Guten Jeden Fast Lang Contra Akk Dat Wiener Schwarzwälder Berliner " +
    "Bello Mimi Merkur Lingua Anna Ben Chris Claudia Eva Julia Julias Karin Katrin Katrins Ken Kim Lena Lisa Maria Markus Max Mei Mia Murat Paul Pauls Peter Petra Sabine Sara Sophie Stefan Thomas Tim Tom Jonas Ahmed " +
    "Albrecht Brandt Chen Hansen Hoffmann Kaya Kraus Lenz Lin Müller Neumann Schmidt Schmitt Wagner Weber Yamamoto Yilmaz Özdemir")
    .split(" "),
);

/** at the start of a sentence these are usually a verb / adverb: 「Fragen Sie …」「Morgen fahre ich …」「Bitte …」 */
const STARTERS = new Set("Bitte Antworten Arbeiten Fragen Frühstücke Treffen Wegen Lesen Mieten Morgen Reisen Stellen Kochen Trinken Schwimmen Einkaufen Fotografieren Telefonieren Präsentieren Recherchieren Feiern Parken Planen Starten Duschen".split(" "));
const TITLES = new Set(["Herr", "Herrn", "Frau", "Familie", "Dr"]);

function resolve(form: string): Noun | null {
  return LEMMAS.get(form) ?? FORMS.get(form) ?? null;
}

/** der/die/das of one capitalised word; compounds take the gender of their last part (Goethestraße → die Straße) */
export function lookupNoun(form: string, guess = true): Noun | null {
  const hit = resolve(form);
  if (hit || !guess) return hit;
  if (NOT_NOUNS.has(form) || form.length < 6) return null;
  for (let i = 2; i <= form.length - 4; i++) {
    const tail = form.slice(i).replace(/^-/, "");
    const base = resolve(tail[0].toUpperCase() + tail.slice(1));
    if (!base || base.genders[0] === "pl" || base.note) continue;
    const head = form.slice(0, form.length - tail.length);
    const join = (w: string) => head + (head.endsWith("-") ? w : w[0].toLowerCase() + w.slice(1));
    return { lemma: join(base.lemma), genders: base.genders, plural: base.plural && join(base.plural), zh: "", note: `複合字，詞性看最後面的 ${base.lemma}（${base.zh}）` };
  }
  for (const [re, g] of ENDINGS) {
    const m = re.exec(form);
    if (m) return { lemma: m[2] ? form.slice(0, -m[2].length) : form, genders: [g], zh: "", note: `從字尾 -${m[1]} 判斷` };
  }
  return null;
}

/** every noun of a German text, in order, each once */
export function nounsIn(text: string): NounHit[] {
  const out = new Map<string, NounHit>();
  let prev = "";
  let prev2 = "";
  const t = text.replace(/\|/g, "");
  for (const m of t.matchAll(/\p{L}[\p{L}'’-]*/gu)) {
    const form = m[0].replace(/[-'’]+$/, "");
    const title = TITLES.has(prev);
    const genitive = /es$/.test(prev) || /es$/.test(prev2); // des (neuen) Autos
    prev2 = prev;
    prev = form;
    if (!/^\p{Lu}/u.test(form) || NOT_NOUNS.has(form) || (title && form !== "Dr")) continue;
    const before = t.slice(0, m.index);
    const after = t.slice(m.index + m[0].length);
    const starts = !before.trim() || /[.!?:…"„“»«(/–—•]\s*$/.test(before);
    if (starts) {
      if (form === "Bitte" || /^ (Sie|wir|ich|du|ihr)\b/.test(after)) continue;
      if (STARTERS.has(form) && t.trim() !== form && !/^\s*[?/]/.test(after)) continue;
    }
    const noun = lookupNoun(form, !starts);
    if (!noun || out.has(noun.lemma)) continue;
    // only claim 「複數」 when the form can't also be a singular case form (den Kollegen, des Autos)
    const weak = noun.genders[0] === "m" && /n$/.test(noun.plural ?? "") && form === noun.plural;
    const isPlural = noun.genders[0] !== "pl" && !!noun.plural && form !== noun.lemma && (form === noun.plural || form === `${noun.plural}n`) && !weak && !(genitive && /s$/.test(form));
    out.set(noun.lemma, { ...noun, form, isPlural });
  }
  return [...out.values()];
}
