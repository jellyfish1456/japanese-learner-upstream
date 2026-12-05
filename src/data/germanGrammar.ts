export interface GermanLesson {
  id: string;
  title: string;
  point: string;
  explanation: string;
  examples: { de: string; zh: string }[];
  tip: string;
}

interface GrammarFile {
  level: string;
  lessons: GermanLesson[];
}

const modules = import.meta.glob<GrammarFile>("../../data/german/grammar/*.json", { eager: true, import: "default" });

const BY_LEVEL: Record<string, GermanLesson[]> = {};
for (const f of Object.values(modules)) BY_LEVEL[f.level] = f.lessons;

export function getGermanLessons(level: string): GermanLesson[] {
  return BY_LEVEL[level.toUpperCase()] ?? [];
}
