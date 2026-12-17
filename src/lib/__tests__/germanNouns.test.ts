import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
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
  it("covers every noun in the recorded German content", () => {
    const jobs: { text: string }[] = JSON.parse(readFileSync("scripts/de-audio/jobs.json", "utf8"));
    const missing = new Set<string>();
    for (const { text } of jobs)
      for (const m of text.matchAll(/(?<=[\p{L},;0-9] )\p{Lu}[\p{L}'’-]*/gu)) {
        const w = m[0].replace(/[-'’]+$/, "");
        if (!NOT_NOUNS.has(w) && !lookupNoun(w)) missing.add(w);
      }
    expect([...missing]).toEqual([]);
  });
});
