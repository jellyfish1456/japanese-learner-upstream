export type Article = "der" | "die" | "das";

export interface GermanWord {
  id: string;
  kind: "noun" | "verb" | "adj" | "adv";
  word: string;
  zh: string;
  ex: string;
  exZh: string;
  /** null = plural-only noun (die Eltern) */
  article?: Article | null;
  plural?: string;
  /** verbs: "3sg, Perfekt"; adjectives: comparative forms */
  forms?: string;
}

interface VocabFile {
  level: string;
  words: GermanWord[];
}

const modules = import.meta.glob<VocabFile>("../../data/german/vocab/*.json", { eager: true, import: "default" });

export const GERMAN_VOCAB_LEVELS = ["A1", "A2", "B1"] as const;

const BY_LEVEL: Record<string, GermanWord[]> = {};
for (const f of Object.values(modules)) BY_LEVEL[f.level] = f.words;

export function getGermanVocab(level: string): GermanWord[] {
  return BY_LEVEL[level.toUpperCase()] ?? [];
}

/** Nouns that have a singular article — the pool for the der/die/das quiz. */
export function genderNouns(level?: string): (GermanWord & { article: Article })[] {
  const levels = level ? [level.toUpperCase()] : [...GERMAN_VOCAB_LEVELS];
  return levels.flatMap((l) => getGermanVocab(l)).filter((w): w is GermanWord & { article: Article } => w.kind === "noun" && !!w.article);
}

export const KIND_LABEL: Record<GermanWord["kind"], string> = {
  noun: "名詞",
  verb: "動詞",
  adj: "形容詞",
  adv: "副詞・連接詞",
};

export const ARTICLE_STYLE: Record<Article, { text: string; bg: string; label: string }> = {
  der: { text: "text-blue-600 dark:text-blue-400", bg: "bg-blue-500 hover:bg-blue-600", label: "陽性" },
  die: { text: "text-rose-600 dark:text-rose-400", bg: "bg-rose-500 hover:bg-rose-600", label: "陰性" },
  das: { text: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500 hover:bg-emerald-600", label: "中性" },
};

const RULES: { re: RegExp; article: Article; hint: string }[] = [
  { re: /(ung|heit|keit|schaft|ion|tät|ik|ur|enz|anz|ie)$/, article: "die", hint: "-ung / -heit / -keit / -schaft / -ion / -tät / -ik 結尾幾乎都是 die" },
  { re: /(chen|lein|ment|um|nis)$/, article: "das", hint: "-chen / -lein / -ment / -um 結尾是 das（-nis 多半是 das）" },
  { re: /(ling|ismus|or|ich|ig|ant|ist)$/, article: "der", hint: "-ling / -ismus / -or / -ig / -ant / -ist 結尾是 der" },
  { re: /e$/, article: "die", hint: "-e 結尾大多是 die（但有例外，如 der Name、das Auge）" },
  { re: /er$/, article: "der", hint: "-er 結尾常是 der，特別是人和工具（der Lehrer）" },
];

/** A suffix-based tip, plus whether the rule matches this noun's real article. */
export function genderHint(w: GermanWord & { article: Article }): { hint: string; matches: boolean } | null {
  const lower = w.word.toLowerCase();
  for (const r of RULES) {
    if (r.re.test(lower)) return { hint: r.hint, matches: r.article === w.article };
  }
  return null;
}

/** Noun with article, e.g. "der Mann" / "die Eltern (pl.)". */
export function nounLabel(w: GermanWord): string {
  if (w.kind !== "noun") return w.word;
  return w.article ? `${w.article} ${w.word}` : `${w.word}（複數）`;
}
