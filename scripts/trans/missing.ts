/** npm run trans:missing → the texts that have no translation yet (key, text, 中文). */
import { transKey } from "../../src/lib/trans";
import deJa from "../../src/data/trans/de-ja.json";
import jaDe from "../../src/data/trans/ja-de.json";
import { collectTexts } from "./texts";

const all = collectTexts();
for (const [l, map] of [["ja", jaDe], ["de", deJa]] as const)
  for (const [k, v] of all[l]) if (!(k in map) && transKey(l, v.text)) console.log([l, k, v.text.replace(/\n/g, " / "), v.zh].join("\t"));
