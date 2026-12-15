/**
 * 🏋️ 健身聽力: joins the pre-recorded ja + zh clips into ONE long MP3, so it keeps playing with the
 * phone locked (iOS freezes timers / next-clip logic in the background) and needs no network once
 * built. All clips share one format (scripts/de-audio/generate.py): MPEG-2 Layer III, 24 kHz,
 * 24 kbps mono → every frame is exactly 72 bytes = 24 ms, so bytes ↔ time is exact.
 */
import { jaAudioName, zhAudioName } from "./deAudio";

export type GymMode = "listen" | "recall" | "shadow";

export interface GymSentence {
  text: string;
  zh: string;
}

export interface GymItem extends GymSentence {
  /** seconds in the track */
  start: number;
  end: number;
}

const FRAME = 72;
const FRAME_SEC = 0.024;

/** Clip bytes → bare audio frames (ID3 tag and the Info frame dropped, or the player would stop early). Null if not such an MP3. */
export function mp3Frames(b: Uint8Array): Uint8Array | null {
  let p = 0;
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) p = 10 + ((b[6] & 127) << 21) + ((b[7] & 127) << 14) + ((b[8] & 127) << 7) + (b[9] & 127);
  const isFrame = (i: number) => b[i] === 0xff && b[i + 1] === 0xf3;
  if (!isFrame(p)) return null;
  const tag = String.fromCharCode(...b.subarray(p + 13, p + 17));
  if (tag === "Info" || tag === "Xing") {
    const kbps = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160][b[p + 2] >> 4] ?? 0;
    p += Math.floor((72 * kbps * 1000) / 24000);
  }
  if (!isFrame(p) || b[p + 2] >> 4 !== 3) return null;
  return b.subarray(p, p + Math.floor((b.length - p) / FRAME) * FRAME);
}

/** Valid silent frames (header + empty side info). */
export function silence(sec: number): Uint8Array<ArrayBuffer> {
  const n = Math.max(1, Math.round(sec / FRAME_SEC));
  const out = new Uint8Array(n * FRAME);
  for (let i = 0; i < n; i++) out.set([0xff, 0xf3, 0x34, 0xc4], i * FRAME);
  return out;
}

const seconds = (b: Uint8Array) => (b.length / FRAME) * FRAME_SEC;

/** One sentence as a sequence of clips and pauses. `zh` may be missing. */
export function sentenceParts(mode: GymMode, ja: Uint8Array, zh: Uint8Array | null): Uint8Array[] {
  const gap = (s: number) => silence(s);
  // time to think / repeat grows with the sentence
  const think = gap(seconds(ja) * 1.3 + 1);
  if (mode === "recall" && zh) return [zh, think, ja, gap(0.8), ja, gap(1.6)];
  if (mode === "shadow") return [...(zh ? [zh, gap(0.6)] : []), ja, think, ja, think];
  return [ja, gap(1), ...(zh ? [zh, gap(0.7)] : []), ja, gap(1.6)];
}

async function fetchFrames(path: string): Promise<Uint8Array | null> {
  const r = await fetch(`${import.meta.env.BASE_URL}${path}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return mp3Frames(new Uint8Array(await r.arrayBuffer()));
}

export interface GymTrack {
  blob: Blob;
  items: GymItem[];
  duration: number;
}

/**
 * Build a track of about `targetSec` seconds; a short list starts over until the time is filled.
 * Sentences without a recording are skipped. Throws when the network fails.
 */
export async function buildTrack(
  list: GymSentence[],
  mode: GymMode,
  targetSec: number,
  onProgress: (ratio: number) => void,
  signal: AbortSignal,
): Promise<GymTrack> {
  const chunks: BlobPart[] = [];
  const items: GymItem[] = [];
  const ready: { s: GymSentence; parts: Uint8Array[] }[] = [];
  let t = 0;
  const push = (s: GymSentence, parts: Uint8Array[]) => {
    const start = t;
    for (const p of parts) {
      chunks.push(p as Uint8Array<ArrayBuffer>);
      t += seconds(p);
    }
    items.push({ ...s, start, end: t });
  };
  const BATCH = 8;
  for (let i = 0; i < list.length && t < targetSec; i += BATCH) {
    const got = await Promise.all(
      list.slice(i, i + BATCH).map(async (s) => {
        const [ja, zh] = await Promise.all([fetchFrames(`audio/ja/${jaAudioName(s.text)}`), fetchFrames(`audio/zh/${zhAudioName(s.zh)}`)]);
        return ja ? { s, parts: sentenceParts(mode, ja, zh) } : null;
      }),
    );
    if (signal.aborted) throw new Error("aborted");
    for (const g of got) {
      if (!g || t >= targetSec) continue;
      ready.push(g);
      push(g.s, g.parts);
    }
    onProgress(Math.min(1, Math.max(t / targetSec, (i + BATCH) / list.length)));
  }
  if (!ready.length) throw new Error("empty");
  for (let i = 0; t < targetSec; i++) push(ready[i % ready.length].s, ready[i % ready.length].parts);
  return { blob: new Blob(chunks, { type: "audio/mpeg" }), items, duration: t };
}

/** Index of the sentence playing at `sec`. */
export function itemAt(items: GymItem[], sec: number): number {
  let lo = 0;
  let hi = items.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (items[mid].start <= sec + 0.01) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
