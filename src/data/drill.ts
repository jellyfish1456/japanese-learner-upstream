import type { Lang } from "../lib/language";
import { SPEAKING_SCENARIOS } from "./speakingScenarios";
import { SPEAKING_SCENARIOS_DE } from "./speakingScenariosDe";
import { getGermanDialogues } from "./germanDialogues";
import { getGermanLessons } from "./germanGrammar";
import { GOETHE } from "./germanGoethe";
import { TRAVEL } from "./germanTravel";
import { notesFor } from "./notes";
import { DRAMA_CLIPS, dramaTopicId } from "./drama";
import { SCENES, sceneSentenceId, sceneTopicId } from "./scenePhrases";
import { getGermanVocab, KIND_LABEL, type GermanWord } from "./germanVocab";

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

interface JaGrammarFile {
  level: string;
  data: { id: string; japanese: string; examples?: { sentence: string; chinese: string }[] }[];
}

interface JaVocabFile {
  level: string;
  data: { id: string; full_explanation: string; example_chinese?: string }[];
}

const jaGrammar = import.meta.glob<JaGrammarFile>("../../data/grammar-n*.json", { eager: true, import: "default" });
const jaVocab = import.meta.glob<JaVocabFile>("../../data/n*_vocab.json", { eager: true, import: "default" });

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const fits = (t: string) => t.length >= 4 && t.length <= 30;

/** Grammar example sentences (【】 markers stripped), ~15 per topic. IDs: gx-{grammarId}-{i}. */
function jaGrammarTopics(level: string): DrillTopic[] {
  const file = Object.values(jaGrammar).find((f) => f.level === level);
  if (!file) return [];
  const items = file.data.flatMap((g) =>
    (g.examples ?? [])
      .map((e, i) => ({ id: `gx-${g.id}-${i}`, text: e.sentence.replace(/[【】]/g, ""), zh: e.chinese, point: g.japanese }))
      .filter((x) => fits(x.text)),
  );
  return chunk(items, 15).map((c, i) => {
    const points = [...new Set(c.map((x) => x.point))];
    return {
      id: `gx-${level.toLowerCase()}-${i + 1}`,
      emoji: "📐",
      title: `文法句型 ${i + 1}：${points.slice(0, 3).join("、")}${points.length > 3 ? "⋯" : ""}`,
      sentences: c.map(({ id, text, zh }) => ({ id, text, zh })),
    };
  });
}

/** Vocab example sentences (text after the last 例：), 25 per topic. IDs: vx-{vocabId}. */
function jaVocabTopics(level: string): DrillTopic[] {
  const file = Object.values(jaVocab).find((f) => f.level === level);
  if (!file) return [];
  const items = file.data
    .filter((v) => v.full_explanation.includes("例：") && v.example_chinese)
    .map((v) => ({ id: `vx-${v.id}`, text: v.full_explanation.split("例：").pop()!.trim(), zh: v.example_chinese! }))
    .filter((x) => fits(x.text));
  return chunk(items, 25).map((c, i) => ({ id: `vx-${level.toLowerCase()}-${i + 1}`, emoji: "🔤", title: `單字例句 ${i + 1}`, sentences: c }));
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
    topics.unshift(...jaGrammarTopics(file.level));
    topics.push(...jaVocabTopics(file.level));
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

const VOCAB_CHUNK = 20;
const KIND_EMOJI: Record<GermanWord["kind"], string> = { noun: "📦", verb: "🏃", adj: "🎨", adv: "🔗" };

/** Vocab example sentences, grouped by word type in chunks of 20. IDs derive from the word id, so regrouping is safe. */
function vocabTopics(level: string): DrillTopic[] {
  const words = getGermanVocab(level);
  const topics: DrillTopic[] = [];
  for (const kind of ["noun", "verb", "adj", "adv"] as const) {
    const ws = words.filter((w) => w.kind === kind);
    const n = Math.ceil(ws.length / VOCAB_CHUNK);
    for (let i = 0; i < n; i++) {
      topics.push({
        id: `dvx-${level.toLowerCase()}-${kind}-${i + 1}`,
        emoji: KIND_EMOJI[kind],
        title: `單字例句：${KIND_LABEL[kind]}${n > 1 ? ` ${i + 1}` : ""}`,
        sentences: ws.slice(i * VOCAB_CHUNK, (i + 1) * VOCAB_CHUNK).map((w) => ({ id: `${w.id}-ex`, text: w.ex, zh: w.exZh })),
      });
    }
  }
  return topics;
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
        ...GOETHE.filter((g) => g.level === f.level).map((g) => ({
          id: `gt-${g.level.toLowerCase()}`,
          emoji: "📝",
          title: `歌德口說：${g.level} 必備句`,
          sentences: g.speaking.map((p, i) => ({ id: `gt-${g.level.toLowerCase()}-${i}`, text: p.de, zh: p.zh })),
        })),
        ...(f.level === "A2"
          ? [{ id: "trv-de", emoji: "🗺️", title: "旅遊實用句", sentences: TRAVEL.map((r) => ({ id: `trv-${r.id}`, text: r.phrase.de, zh: r.phrase.zh })) }]
          : []),
        ...getGermanLessons(f.level).map((l) => ({
          id: `dgx-${l.id}`,
          emoji: "📐",
          title: `文法：${l.title}`,
          sentences: l.examples.map((e, i) => ({ id: `dgx-${l.id}-${i}`, text: e.de, zh: e.zh })),
        })),
        ...f.topics,
        ...getGermanDialogues(f.level).map((d) => ({
          id: d.id,
          emoji: d.emoji,
          title: `對話：${d.title}`,
          sentences: d.lines.map((l, i) => ({ id: `${d.id}-${i}`, text: l.de, zh: l.zh })),
        })),
        ...vocabTopics(f.level),
      ],
    }))
    .sort((a, b) => DE_ORDER.indexOf(a.level) - DE_ORDER.indexOf(b.level));
}

export type TopicGroup = "scene" | "drama" | "speak" | "life" | "grammar" | "dialogue" | "vocab";

export const TOPIC_GROUPS: { id: TopicGroup; label: string }[] = [
  { id: "scene", label: "🎬 場景短句" },
  { id: "drama", label: "🎥 日劇片段" },
  { id: "speak", label: "🎙️ 口說情境" },
  { id: "life", label: "🌱 生活短句" },
  { id: "grammar", label: "📐 文法句型" },
  { id: "dialogue", label: "💬 對話" },
  { id: "vocab", label: "🔤 單字例句" },
];

export function topicGroup(topicId: string): TopicGroup {
  if (topicId.startsWith("sc-")) return "scene";
  if (topicId.startsWith("dr-")) return "drama";
  if (topicId.startsWith("sp-") || topicId.startsWith("gt-") || topicId.startsWith("note-")) return "speak";
  if (topicId.startsWith("gx-") || topicId.startsWith("dgx-")) return "grammar";
  if (topicId.startsWith("vx-") || topicId.startsWith("dvx-")) return "vocab";
  if (topicId.startsWith("de-") || topicId.startsWith("trv-")) return "life";
  return "dialogue";
}

/**
 * A topic's number in its group (「約朋友出去 10」, same number as in the 日常對話 list). Null for
 * titles that carry their own number (文法句型 3, 單字例句 2) and for 我的筆記.
 */
export function topicNumber(level: DrillLevel, topicId: string): number | null {
  const g = topicGroup(topicId);
  if (g === "grammar" || g === "vocab" || topicId.startsWith("note-")) return null;
  const i = level.topics.filter((t) => topicGroup(t.id) === g && !t.id.startsWith("note-")).findIndex((t) => t.id === topicId);
  return i < 0 ? null : i + 1;
}

/** 🎬 場景短句 as their own first level「場景」. */
function sceneLevel(lang: Lang): DrillLevel {
  const l = lang;
  return {
    level: "場景",
    topics: SCENES.map((sc) => ({
      id: sceneTopicId(l, sc.id),
      emoji: sc.emoji,
      title: `場景：${sc.title}`,
      sentences: sc.phrases.map((p, i) => ({ id: sceneSentenceId(l, sc.id, i), text: l === "ja" ? p.ja : p.de, zh: p.zh })),
    })),
  };
}

/** 🎥 Learn from Drama: the sentences that go with each clip (Japanese only). */
function dramaLevel(): DrillLevel {
  return {
    level: "日劇",
    topics: DRAMA_CLIPS.map((c) => ({
      id: dramaTopicId(c.id),
      emoji: c.emoji,
      title: `${c.dramaZh}：${c.title}`,
      sentences: c.lines.map(([zh, ja], i) => ({ id: `${dramaTopicId(c.id)}-${i}`, text: ja, zh })),
    })),
  };
}

const CACHE: Partial<Record<Lang, DrillLevel[]>> = {};

/** The user's own notes (data/notes) as one topic at the first level. IDs: note-{itemId}[-ex]. */
function notesTopic(lang: Lang): DrillTopic {
  const sentences: DrillSentence[] = [];
  for (const b of [...notesFor(lang)].reverse())
    for (const it of b.items) {
      sentences.push({ id: `note-${it.id}`, text: it.text, zh: it.zh });
      if (it.ex && it.exZh) sentences.push({ id: `note-${it.id}-ex`, text: it.ex, zh: it.exZh });
    }
  return { id: `note-${lang}`, emoji: "📒", title: "我的筆記", sentences };
}

export function getDrillLevels(lang: Lang): DrillLevel[] {
  if (!CACHE[lang]) {
    const levels = lang === "ja" ? buildJapanese() : buildGerman();
    const notes = notesTopic(lang);
    if (notes.sentences.length > 0 && levels[0]) levels[0].topics.unshift(notes);
    if (lang === "ja") levels.unshift(dramaLevel());
    levels.unshift(sceneLevel(lang));
    CACHE[lang] = levels;
  }
  return CACHE[lang]!;
}

export function findTopic(lang: Lang, topicId: string): { level: string; topic: DrillTopic } | null {
  for (const lv of getDrillLevels(lang)) {
    const t = lv.topics.find((x) => x.id === topicId);
    if (t) return { level: lv.level, topic: t };
  }
  return null;
}
