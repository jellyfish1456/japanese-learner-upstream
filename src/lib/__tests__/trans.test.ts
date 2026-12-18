import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { collectTexts } from "../../../scripts/trans/texts";
import deJa from "../../data/trans/de-ja.json";
import jaDe from "../../data/trans/ja-de.json";
import { audioName, jaAudioName } from "../deAudio";
import { lookup, transKey, transParts, transPlain } from "../trans";

describe("D / J translations", () => {
  it("ignores punctuation, block marks and reading marks in the key", () => {
    expect(transKey("ja", "【明日《あした》】、|行きます。")).toBe("明日行きます");
    expect(transKey("de", "Wie geht's, |Anna?")).toBe("Wie geht's Anna");
  });
  it("prefers the exact text to the key", () => {
    expect(lookup(jaDe, "ja", "元気？")).toBe("Wie geht's dir?");
    expect(lookup(jaDe, "ja", "元気")).toContain("gesund");
  });
  it("reads the [漢字|かな] marks", () => {
    expect(transPlain("[私|わたし]は[猫|ねこ]が")).toBe("私は猫が");
    expect(transParts("お[茶|ちゃ]を")).toEqual([{ text: "お" }, { text: "茶", reading: "ちゃ" }, { text: "を" }]);
  });
  // new content: `npm run trans:missing` lists what to add to src/data/trans/*.json
  it("has an entry for every sentence on the site", () => {
    const all = collectTexts();
    expect(all.ja.size).toBeGreaterThan(10000);
    expect([...all.ja.keys()].filter((k) => !(k in jaDe))).toEqual([]);
    expect([...all.de.keys()].filter((k) => !(k in deJa))).toEqual([]);
  }, 30000);
  it("keeps the readings well-formed", () => {
    expect(Object.values(deJa).filter((v) => /[[\]|]/.test(transPlain(v)))).toEqual([]);
  });
  // the 🔊 in the D / J popup plays a recording: npm run audio:collect / audio:ja:collect, then generate
  it("has a recording for every translation", () => {
    const de = [...new Set(Object.values(jaDe).filter(Boolean))].filter((t) => !existsSync(`public/audio/de/${audioName(t)}`));
    const ja = [...new Set(Object.values(deJa).map(transPlain))].filter((t) => !existsSync(`public/audio/ja/${jaAudioName(t)}`));
    expect(ja).toEqual([]);
    expect(de.length).toBe(0);
  });
});
