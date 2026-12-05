import type { Lang } from "../lib/language";
import { SPEAKING_SCENARIOS } from "./speakingScenarios";
import { SPEAKING_SCENARIOS_DE } from "./speakingScenariosDe";

export interface DrillSentence {
  id: string;
  text: string;
  zh: string;
}

export interface DrillTopic {
  id: string;
  emoji: string;
  title: string;
  sentences: DrillSentence[];
}

export interface DrillLevel {
  level: string;
  topics: DrillTopic[];
}

interface DialogueFile {
  level: string;
  dialogues: { id: string; title: string; lines: { japanese: string; chinese: string }[] }[];
}

interface GermanFile {
  level: string;
  topics: DrillTopic[];
}

const jaModules = import.meta.glob<DialogueFile>("../../data/dialogues/*.json", { eager: true, import: "default" });
const deModules = import.meta.glob<GermanFile>("../../data/german/sentences/*.json", { eager: true, import: "default" });

const JA_ORDER = ["N5", "N4", "N3"];
const DE_ORDER = ["A1", "A2", "B1"];

function buildJapanese(): DrillLevel[] {
  const levels: DrillLevel[] = [];
  for (const file of Object.values(jaModules)) {
    const seen = new Set<string>();
    const topics: DrillTopic[] = file.dialogues.map((d) => ({
      id: d.id,
      emoji: "💬",
      title: d.title,
      sentences: d.lines
        .map((l, i) => ({ id: `${d.id}-${i}`, text: l.japanese, zh: l.chinese }))
        .filter((s) => {
          const len = s.text.length;
          if (len < 4 || len > 30 || seen.has(s.text)) return false;
          seen.add(s.text);
          return true;
        }),
    }));
    if (file.level === "N4") {
      topics.unshift(
        ...SPEAKING_SCENARIOS.map((s) => ({
          id: `sp-${s.id}`,
          emoji: s.emoji,
          title: `口說：${s.title}`,
          sentences: s.phrases.map((p, i) => ({ id: `sp-${s.id}-${i}`, text: p.text, zh: p.zh })),
        })),
      );
    }
    levels.push({ level: file.level, topics: topics.filter((t) => t.sentences.length > 0) });
  }
  return levels.sort((a, b) => JA_ORDER.indexOf(a.level) - JA_ORDER.indexOf(b.level));
}

function buildGerman(): DrillLevel[] {
  return Object.values(deModules)
    .map((f) => ({
      level: f.level,
      topics: [
        ...SPEAKING_SCENARIOS_DE.filter((s) => s.level === f.level).map((s) => ({
          id: `sp-${s.id}`,
          emoji: s.emoji,
          title: `口說：${s.title}`,
          sentences: s.phrases.map((p, i) => ({ id: `sp-${s.id}-${i}`, text: p.text, zh: p.zh })),
        })),
        ...f.topics,
      ],
    }))
    .sort((a, b) => DE_ORDER.indexOf(a.level) - DE_ORDER.indexOf(b.level));
}

const CACHE: Partial<Record<Lang, DrillLevel[]>> = {};

export function getDrillLevels(lang: Lang): DrillLevel[] {
  if (!CACHE[lang]) CACHE[lang] = lang === "ja" ? buildJapanese() : buildGerman();
  return CACHE[lang]!;
}

export function findTopic(lang: Lang, topicId: string): { level: string; topic: DrillTopic } | null {
  for (const lv of getDrillLevels(lang)) {
    const t = lv.topics.find((x) => x.id === topicId);
    if (t) return { level: lv.level, topic: t };
  }
  return null;
}
