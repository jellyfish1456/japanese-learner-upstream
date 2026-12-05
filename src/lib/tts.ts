import { pickBestVoice } from "./ttsVoice";
/** Return the best available Japanese TTS voice (user's choice first, never novelty voices). */
export function getBestJapaneseVoice(): SpeechSynthesisVoice | null {
  return pickBestVoice();
}
