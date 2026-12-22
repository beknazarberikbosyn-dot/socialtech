// What we really know about a topic. Four states, never a guess:
//   solid   — mastered: confirmed by at least two independent right answers
//   gap     — not mastered: at least two wrong answers
//   shaky   — not enough data: one answer, or answers that contradict each other
//   unknown — not checked at all

import { TOPICS } from "../data/graph.js";
import { taskById } from "../data/gen.js";

export type Level = "unknown" | "gap" | "shaky" | "solid";
export type Ev = { d: number; ok: boolean };

/** Judged by the last three independent answers. */
export function verdict(all: Ev[]): Level {
  const ev = all.slice(-3);
  if (!ev.length) return "unknown";
  // A wrong hard task says little about the topic itself; so does a right easy one.
  const good = ev.filter((e) => e.ok && e.d >= 0).length;
  const bad = ev.filter((e) => !e.ok && e.d <= 0).length;
  if (good >= 2 && bad <= 1) return "solid";
  if (bad >= 2 && good <= 1) return "gap";
  return "shaky";
}

export type AnswerLike = { taskId: string; topicId: string; correct: boolean; hintsUsed: number; at: string; d?: number };

/** Independent answers only: the first try of each task, and right answers without hints. */
export function evidenceOf(answers: AnswerLike[]): Record<string, Ev[]> {
  const out: Record<string, Ev[]> = {};
  const seen = new Set<string>();
  for (const a of [...answers].sort((x, y) => x.at.localeCompare(y.at))) {
    if (seen.has(a.taskId)) continue;
    seen.add(a.taskId);
    if (a.correct && a.hintsUsed > 0) continue;
    (out[a.topicId] ??= []).push({ d: a.d ?? taskById(a.taskId)?.difficulty ?? 0, ok: a.correct });
  }
  return out;
}

export function levelsOf(answers: AnswerLike[]): Record<string, Level> {
  const ev = evidenceOf(answers);
  return Object.fromEntries(TOPICS.map((t) => [t.id, verdict(ev[t.id] ?? [])]));
}

/**
 * Root gap = a topic that is not mastered while everything it stands on IS mastered.
 * If a prerequisite was not checked, the gap is only "possible": the cause may be lower.
 */
export function rootsOf(levels: Record<string, Level | undefined>): { confirmed: string[]; possible: string[] } {
  const confirmed: string[] = [];
  const possible: string[] = [];
  for (const t of TOPICS) {
    if (levels[t.id] !== "gap") continue;
    const below = t.prereqs.map((p) => levels[p] ?? "unknown");
    if (below.every((l) => l === "solid")) confirmed.push(t.id);
    else if (!below.includes("gap")) possible.push(t.id);
  }
  return { confirmed, possible };
}
