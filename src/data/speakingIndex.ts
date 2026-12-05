import { SPEAKING_SCENARIOS, type SpeakingScenario } from "./speakingScenarios";
import { SPEAKING_SCENARIOS_DE } from "./speakingScenariosDe";

export function getSpeakingScenarios(lang: "ja" | "de"): SpeakingScenario[] {
  return lang === "de" ? SPEAKING_SCENARIOS_DE : SPEAKING_SCENARIOS;
}

export function findSpeakingScenario(id: string): SpeakingScenario | undefined {
  return SPEAKING_SCENARIOS.find((s) => s.id === id) ?? SPEAKING_SCENARIOS_DE.find((s) => s.id === id);
}
