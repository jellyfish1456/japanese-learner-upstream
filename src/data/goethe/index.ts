import { EXAM_A1 } from "./a1";
import { EXAM_A2 } from "./a2";
import { EXAM_B1 } from "./b1";
import type { ExamLevel, ExamTeil, SpeakingTask, WritingTask } from "./types";

export const EXAMS: ExamLevel[] = [EXAM_A1, EXAM_A2, EXAM_B1];

export function getExam(level: string): ExamLevel | undefined {
  return EXAMS.find((e) => e.level === level.toUpperCase());
}

export function findTeile(level: string, module: string, teil?: number): ExamTeil[] {
  return (getExam(level)?.teile ?? []).filter((t) => t.module === module && (teil === undefined || t.teil === teil));
}

export function findWriting(id: string): WritingTask | undefined {
  for (const e of EXAMS) {
    const w = e.writing.find((x) => x.id === id);
    if (w) return w;
  }
  return undefined;
}

export function findSpeaking(id: string): SpeakingTask | undefined {
  for (const e of EXAMS) {
    const s = e.speaking.find((x) => x.id === id);
    if (s) return s;
  }
  return undefined;
}
