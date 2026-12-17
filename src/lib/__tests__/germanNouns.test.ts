import { describe, expect, it } from "vitest";
import { getDrillLevels } from "../../data/drill";
import { getGermanDialogues } from "../../data/germanDialogues";
import { EXAMS } from "../../data/goethe";
import { lookupNoun, NOT_NOUNS, nounsIn } from "../../data/germanNouns";

const art = (t: string) => nounsIn(t).map((n) => `${n.genders.join("")} ${n.lemma}`);

describe("German noun genders", () => {
  it("finds nouns, plurals and case forms", () => {
    expect(art("Ich fahre mit dem Bus zur Schule.")).toEqual(["m Bus", "f Schule"]);
    expect(nounsIn("Die Kinder spielen.")[0]).toMatchObject({ lemma: "Kind", genders: ["n"], isPlural: true });
    expect(art("Wegen des Wetters bleibe ich zu Hause.")).toEqual(["n Wetter", "n Haus"]);
  });
  it("skips names, polite Sie and sentence-initial verbs", () => {
    expect(art("Guten Tag, Herr Bauer! Kennen Sie Frau Lang?")).toEqual(["m Tag", "m Herr", "f Frau"]);
    expect(art("Morgen fahre ich nach Berlin.")).toEqual(["n Berlin"]);
    expect(art("Guten Morgen!")).toEqual(["m Morgen"]);
    expect(art("Bitte warten Sie.")).toEqual([]);
  });
  it("derives unknown compounds from the last part", () => {
    expect(lookupNoun("Haustürschlüssel")?.genders).toEqual(["m"]);
    expect(lookupNoun("Goethestraße")?.genders).toEqual(["f"]);
  });
  it("covers every noun in the German content", () => {
    const texts = getDrillLevels("de").flatMap((l) => l.topics.flatMap((t) => t.sentences.map((x) => x.text)));
    for (const l of ["A1", "A2", "B1"]) for (const d of getGermanDialogues(l)) texts.push(...d.lines.map((x) => x.de));
    for (const e of EXAMS) for (const t of e.teile) for (const it of t.items) if (it.script) texts.push(...it.script.map((x) => x.text));
    expect(texts.length).toBeGreaterThan(1500);
    const missing = new Set<string>();
    for (const text of texts)
      for (const m of text.matchAll(/(?<=[\p{L},;0-9] )\p{Lu}[\p{L}'’-]*/gu)) {
        const w = m[0].replace(/[-'’]+$/, "");
        if (!NOT_NOUNS.has(w) && !lookupNoun(w)) missing.add(w);
      }
    expect([...missing]).toEqual([]);
  });
});
