export interface GermanDialogue {
  id: string;
  emoji: string;
  title: string;
  scene: string;
  lines: { speaker: string; de: string; zh: string }[];
}

interface DialogueFile {
  level: string;
  dialogues: GermanDialogue[];
}

const modules = import.meta.glob<DialogueFile>("../../data/german/dialogues/*.json", { eager: true, import: "default" });

const BY_LEVEL: Record<string, GermanDialogue[]> = {};
for (const f of Object.values(modules)) BY_LEVEL[f.level] = f.dialogues;

export function getGermanDialogues(level: string): GermanDialogue[] {
  return BY_LEVEL[level.toUpperCase()] ?? [];
}

export function findGermanDialogue(id: string): GermanDialogue | undefined {
  for (const ds of Object.values(BY_LEVEL)) {
    const d = ds.find((x) => x.id === id);
    if (d) return d;
  }
  return undefined;
}
