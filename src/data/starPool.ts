import type { Lang } from "../lib/language";
import { loadSentenceStars, plainSentence, starSentenceId } from "../lib/sentenceStars";
import { CASE_ITEMS, DUO_WORDS, FALSE_FRIENDS, POLITE_ITEMS, deText, jaText } from "./duo";
import { getDrillLevels, type DrillSentence } from "./drill";

const ZH: Partial<Record<Lang, Map<string, string>>> = {};

/** text → 中文 for every sentence we know (drill sources + 雙語同步), to show a prompt for starred lines */
function zhMap(lang: Lang): Map<string, string> {
  if (ZH[lang]) return ZH[lang]!;
  const m = new Map<string, string>();
  const add = (t: string, zh: string) => {
    const k = plainSentence(t);
    if (zh && !m.has(k)) m.set(k, zh);
  };
  for (const lv of getDrillLevels(lang)) for (const t of lv.topics) for (const s of t.sentences) add(s.text, s.zh);
  for (const c of CASE_ITEMS) add(lang === "ja" ? jaText(c.ja) : deText(c.de), c.zh);
  for (const w of DUO_WORDS) add(lang === "ja" ? w.ja : w.de, w.zh);
  for (const f of FALSE_FRIENDS) add(lang === "ja" ? f.ja : f.de, lang === "ja" ? f.jaMean : f.deMean);
  for (const p of POLITE_ITEMS) {
    if (lang === "ja") {
      add(p.casual, p.zh);
      add(p.polite, p.zh);
    } else {
      add(p.du, p.zh);
      add(p.sie, p.zh);
    }
  }
  ZH[lang] = m;
  return m;
}

/** starred sentences of one language as drill sentences (newest first) */
export function starredSentences(lang: Lang): DrillSentence[] {
  const m = zhMap(lang);
  return loadSentenceStars()
    .filter((s) => s.lang === lang)
    .map((s) => ({ id: starSentenceId(lang, s.text), text: s.text, zh: m.get(plainSentence(s.text)) ?? "（先聽一次再跟著說）" }));
}
