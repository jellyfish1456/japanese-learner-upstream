/**
 * 中文 meaning clips for 🏋️ 健身聽力 (/gym): every drill sentence's zh → scripts/zh{,-de}-audio/jobs.json.
 *   npm run audio:zh:collect && npm run audio:zh:generate
 * Two folders because a joined track needs one bitrate: zh/ = 24 kbps like ja, zh-de/ = 32 kbps like de.
 * File name = zhAudioName(zh); the voice reads the text without （…） notes.
 */
import { writeFileSync } from "node:fs";
import { getDrillLevels } from "../../src/data/drill";
import { ZH_VOICE, zhAudioName } from "../../src/lib/deAudio";

for (const [lang, dir] of [
  ["ja", "zh-audio"],
  ["de", "zh-de-audio"],
] as const) {
  const jobs = new Map<string, { file: string; voice: string; text: string }>();
  for (const l of getDrillLevels(lang))
    for (const t of l.topics)
      for (const s of t.sentences) {
        const text = s.zh
          .replace(/（[^）]*）|\([^)]*\)/g, "")
          .replace(/\s*[／/]\s*/g, "，")
          .trim();
        if (!/[一-鿿]/.test(text)) continue;
        const file = zhAudioName(s.zh);
        jobs.set(file, { file, voice: ZH_VOICE, text });
      }
  const list = [...jobs.values()];
  writeFileSync(`scripts/${dir}/jobs.json`, JSON.stringify(list));
  console.log(`${lang}: ${list.length} Chinese clips, ${list.reduce((n, j) => n + j.text.length, 0)} chars`);
}
