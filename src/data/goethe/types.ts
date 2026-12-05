export type ExamModule = "hoeren" | "lesen" | "schreiben" | "sprechen";

export interface ScriptLine {
  /** Speaker key; same key = same voice. */
  sp: string;
  text: string;
}

export interface ExamItem {
  /** Hören: script read by TTS (hidden until submitted). */
  audio?: ScriptLine[];
  /** Lesen: stimulus shown for this item (sign, ad, short text). */
  text?: string;
  q: string;
  opts: string[];
  /** index of the correct option */
  a: number;
  /** Chinese translation of the stimulus + question, shown after submitting. */
  zh?: string;
}

export interface ExamTeil {
  id: string;
  level: string;
  module: "hoeren" | "lesen";
  teil: number;
  /** German instruction as printed in the exam. */
  aufgabe: string;
  /** What this part tests, in Chinese. */
  task: string;
  /** How often the audio is played in the real exam. */
  plays?: 1 | 2;
  /** Stimulus shared by all items (long text / ad list / long audio). */
  shared?: { label?: string; text: string }[];
  sharedAudio?: ScriptLine[];
  sharedZh?: string;
  items: ExamItem[];
}

export interface WritingTask {
  id: string;
  level: string;
  teil: number;
  kind: "form" | "text";
  /** Chinese description of the task type. */
  task: string;
  situation: string;
  situationZh: string;
  /** form: source text + fields to fill */
  source?: string;
  fields?: { label: string; answers: string[] }[];
  /** text: content points the answer must cover */
  points?: string[];
  words?: number;
  formal?: boolean;
  model?: string;
  modelZh?: string;
  redemittel?: { de: string; zh: string }[];
}

export interface SpeakingCard {
  front: string;
  sub?: string;
  samples: { de: string; zh: string }[];
}

export interface SpeakingTask {
  id: string;
  level: string;
  teil: number;
  title: string;
  task: string;
  instruction: string;
  /** Random-draw cards (A1/A2 question & request cards, B1 topics). */
  cards?: SpeakingCard[];
  /** A worked example dialogue or monologue. */
  model?: { sp?: string; de: string; zh: string }[];
  redemittel?: { de: string; zh: string }[];
  /** Role for ChatGPT when simulating this part. */
  gptRole: string;
}

export interface ExamLevel {
  level: string;
  name: string;
  pass: string;
  modules: { id: ExamModule; name: string; zh: string; time: string; desc: string }[];
  teile: ExamTeil[];
  writing: WritingTask[];
  speaking: SpeakingTask[];
}

export const RF = ["Richtig", "Falsch"];
export const JN = ["Ja", "Nein"];
