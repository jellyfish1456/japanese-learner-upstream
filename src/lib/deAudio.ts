/**
 * Pre-generated German neural-voice audio (Microsoft Edge TTS, see scripts/de-audio/).
 * Files live in public/audio/de/<hash>.mp3, keyed by voice + normalized text, so the
 * runtime and the generator agree on the filename without a manifest.
 * Missing files fall back to the browser's speechSynthesis.
 */

export const DE_DEFAULT_VOICE = "de-DE-TanjaNeural";
const FEMALE = ["de-DE-TanjaNeural", "de-AT-IngridNeural", "de-CH-LeniNeural"];
const MALE = ["de-DE-ChristophNeural", "de-AT-JonasNeural", "de-CH-JanNeural"];
const MALE_LABELS = new Set(["M", "B", "R", "Brandt", "Herr"]);

export function normalizeDe(text: string): string {
  return text.replace(/\|/g, "").replace(/\s+/g, " ").trim();
}

/** cyrb53 — small, fast, good-enough 53-bit string hash. Must match scripts/de-audio. */
function cyrb53(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function audioName(text: string, voice = DE_DEFAULT_VOICE): string {
  return `${cyrb53(`${voice}|${normalizeDe(text)}`)}.mp3`;
}

/** Voice for a speaker label within a script: women and men alternate through distinct voices. */
export function voiceForSpeaker(sp: string, speakers: string[]): string {
  const male = MALE_LABELS.has(sp);
  const same = speakers.filter((s) => MALE_LABELS.has(s) === male);
  const pool = male ? MALE : FEMALE;
  return pool[Math.max(0, same.indexOf(sp)) % pool.length];
}

// One shared element: once iOS Safari has played it from a tap, later programmatic plays are allowed.
let el: HTMLAudioElement | null = null;
let token = 0;

export function stopDeAudio(): void {
  token++;
  el?.pause();
}

/**
 * Play the neural recording. Calls onEnd when finished; calls onMissing (instead of onEnd)
 * if the file doesn't exist or can't play, so the caller can fall back to speechSynthesis.
 */
export function playDeAudio(text: string, voice: string, rate: number, onEnd: () => void, onMissing: () => void): void {
  stopDeAudio();
  const my = token;
  el ??= new Audio();
  const a = el;
  let settled = false;
  const finish = (cb: () => void) => () => {
    if (settled || my !== token) return;
    settled = true;
    cb();
  };
  a.onended = finish(onEnd);
  a.onerror = finish(onMissing);
  a.src = `${import.meta.env.BASE_URL}audio/de/${audioName(text, voice)}`;
  a.preservesPitch = true;
  a.defaultPlaybackRate = rate;
  a.playbackRate = rate;
  a.play().catch(finish(onMissing));
}
