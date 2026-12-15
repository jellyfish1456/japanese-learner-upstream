import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { itemAt, mp3Frames, sentenceParts, silence } from "../gymTrack";

const clip = (lang: string) => new Uint8Array(readFileSync(`public/audio/${lang}/${readdirSync(`public/audio/${lang}`).find((f) => f.endsWith(".mp3"))}`));

describe("gymTrack", () => {
  it.each([
    ["ja", "ja", 72, 3],
    ["zh", "ja", 72, 3],
    ["de", "de", 96, 4],
    ["zh-de", "de", 96, 4],
  ] as const)("strips tags from %s clips down to bare frames", (dir, lang, size, rate) => {
    const f = mp3Frames(clip(dir), lang)!;
    expect(f.length % size).toBe(0);
    for (let i = 0; i < f.length; i += size) expect([f[i], f[i + 1], f[i + 2] >> 4]).toEqual([0xff, 0xf3, rate]);
  });
  it("rejects anything that is not such an MP3 (e.g. an HTML fallback page)", () => {
    expect(mp3Frames(new TextEncoder().encode("<!doctype html><html></html>"), "ja")).toBeNull();
  });
  it("recall puts the Chinese first and leaves time to think; no Chinese → plain listening", () => {
    const ja = silence(2, "ja");
    const zh = silence(1, "ja");
    const p = sentenceParts("recall", ja, zh, "ja");
    expect(p[0]).toBe(zh);
    expect(p[1].length).toBeGreaterThan(ja.length);
    expect(sentenceParts("recall", ja, null, "ja")[0]).toBe(ja);
  });
  it("finds the sentence at a time", () => {
    const items = [0, 5, 9].map((start, i) => ({ text: "", zh: "", start, end: [5, 9, 12][i] }));
    expect([0, 4.9, 5, 8, 11.9, 99].map((s) => itemAt(items, s))).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
