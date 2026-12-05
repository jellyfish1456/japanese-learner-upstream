const VOICE_KEY = "jp-learner:tts-voice";

const QUALITY_KEYWORDS = ["google", "enhanced", "premium", "natural", "neural", "wavenet"];
// Real Japanese voices on Apple / Windows / Android.
const GOOD_JA = ["kyoko", "otoya", "o-ren", "hattori", "nanami", "keita", "haruka", "ayumi", "ichiro", "sayaka"];
// Apple "novelty"/character voices — sound robotic, never pick them automatically.
const NOVELTY = ["eddy", "flo", "grandma", "grandpa", "reed", "rocko", "sandy", "shelley", "bad news", "bells", "boing", "bubbles", "cellos", "jester", "organ", "superstar", "trinoids", "whisper", "wobble", "zarvox", "albert", "fred", "junior", "ralph", "kathy"];

function scoreVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  let s = 0;
  if (NOVELTY.some((k) => name.startsWith(k))) s -= 50;
  if (GOOD_JA.some((k) => name.includes(k))) s += 8;
  if (QUALITY_KEYWORDS.some((k) => name.includes(k))) s += 10;
  if (!v.localService) s += 5;
  if (v.lang === "ja-JP") s += 2;
  return s;
}

export function getJapaneseVoices(): SpeechSynthesisVoice[] {
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.startsWith("ja"))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
}

export function getSavedVoiceName(): string | null {
  try {
    return localStorage.getItem(VOICE_KEY);
  } catch {
    return null;
  }
}

export function saveVoiceName(name: string): void {
  try {
    localStorage.setItem(VOICE_KEY, name);
  } catch { /* ignore */ }
}

export function pickBestVoice(): SpeechSynthesisVoice | null {
  const voices = getJapaneseVoices();
  if (voices.length === 0) return null;

  const saved = getSavedVoiceName();
  if (saved) {
    const match = voices.find((v) => v.name === saved);
    if (match) return match;
  }

  return voices[0];
}
