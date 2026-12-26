import { expect, it } from "vitest";
import { existsSync } from "node:fs";
import { getDrillLevels } from "../../data/drill";
import { DRAMA_CLIPS, dramaTopicId } from "../../data/drama";
import { jaAudioName, normalizeJa } from "../deAudio";

it("every drama clip has a video, words and sentences with recordings, and a drill topic", () => {
  expect(new Set(DRAMA_CLIPS.map((c) => c.id)).size).toBe(DRAMA_CLIPS.length);
  expect(new Set(DRAMA_CLIPS.map((c) => c.videoId)).size).toBe(DRAMA_CLIPS.length);
  const topics = getDrillLevels("ja").find((l) => l.level === "日劇")!.topics.map((t) => t.id);
  for (const c of DRAMA_CLIPS) {
    expect(c.videoId).toMatch(/^[\w-]{11}$/);
    expect(topics).toContain(dramaTopicId(c.id));
    const texts = [...c.words.map((w) => w[0]), ...c.lines.map((l) => l[1])];
    expect(texts.filter((t) => !existsSync(`public/audio/ja/${jaAudioName(normalizeJa(t))}`))).toEqual([]);
  }
});
