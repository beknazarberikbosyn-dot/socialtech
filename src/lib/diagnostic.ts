// Adaptive diagnostic over the knowledge graph.
//
// 1. Start from the goal's target topics (e.g. quadratic inequalities for ЕНТ).
// 2. One answer proves nothing, so every topic gets a confirmation:
//      right  → a harder task;          right again → mastered
//      wrong  → another task;           wrong again → not mastered, go to prerequisites
//      the two answers disagree → one extra question; still unclear → "not enough data"
// 3. A topic is a ROOT GAP only when it is not mastered and all its prerequisites were
//    checked and are mastered. If the questions ran out earlier, it is a possible root.
// 4. Tasks the student has already seen are not repeated.

import { topicById, type Task } from "../data/graph";
import { freshTask, taskKey, type Difficulty } from "../data/gen";
import { rootsOf, verdict, type Ev, type Level } from "./evidence";

export type DiagStep = { topicId: string; task: Task; parent: string | null; nth: number };

export type DiagState = {
  stack: string[];
  ev: Record<string, Ev[]>;
  parents: Record<string, string | null>;
  asked: number;
  maxQuestions: number;
  seen: string[];
  seed: number;
};

export const MAX_QUESTIONS = 24;

export function startDiagnostic(targets: string[], seen: Iterable<string> = [], seed = 1, maxQuestions = MAX_QUESTIONS): DiagState {
  return {
    stack: [...targets].reverse(),
    ev: {},
    parents: Object.fromEntries(targets.map((t) => [t, null])),
    asked: 0,
    maxQuestions,
    seen: [...seen],
    seed,
  };
}

/** Difficulty of the next question about a topic, or null when it is decided. */
export function nextDifficulty(ev: Ev[]): Difficulty | null {
  if (!ev.length) return 0;
  if (ev.length === 1) return ev[0].ok ? 1 : 0;
  if (ev.length === 2 && verdict(ev) === "shaky") return 0;
  return null;
}

export function nextStep(s: DiagState): DiagStep | null {
  if (s.asked >= s.maxQuestions) return null;
  for (let i = s.stack.length - 1; i >= 0; i--) {
    const topicId = s.stack[i];
    const ev = s.ev[topicId] ?? [];
    const d = nextDifficulty(ev);
    if (d === null) continue;
    return { topicId, task: freshTask(topicId, d, new Set(s.seen), s.seed + s.asked * 31), parent: s.parents[topicId] ?? null, nth: ev.length + 1 };
  }
  return null;
}

export function answerStep(s: DiagState, step: DiagStep, correct: boolean): DiagState {
  const list = [...(s.ev[step.topicId] ?? []), { d: step.task.difficulty, ok: correct }];
  const ev = { ...s.ev, [step.topicId]: list };
  const parents = { ...s.parents };
  let stack = s.stack;
  if (nextDifficulty(list) === null) {
    stack = stack.filter((t) => t !== step.topicId);
    if (verdict(list) !== "solid") {
      for (const p of topicById(step.topicId).prereqs) {
        if (ev[p]) continue;
        if (!(p in parents)) parents[p] = step.topicId;
        stack = [...stack.filter((t) => t !== p), p];
      }
    }
  }
  return { ...s, stack, ev, parents, asked: s.asked + 1, seen: [...s.seen, taskKey(step.task)] };
}

export type DiagSummary = { status: Record<string, Level>; rootGaps: string[]; possible: string[]; chains: string[][] };

export function summarize(s: DiagState): DiagSummary {
  const status: Record<string, Level> = Object.fromEntries(Object.entries(s.ev).map(([t, ev]) => [t, verdict(ev)]));
  // topics we wanted to check but did not reach
  for (const t of s.stack) status[t] ??= "unknown";
  const { confirmed, possible } = rootsOf(status);
  const chainOf = (g: string) => {
    const chain = [g];
    for (let cur = s.parents[g]; cur; cur = s.parents[cur]) chain.push(cur);
    return chain; // root gap → … → target
  };
  return { status, rootGaps: confirmed, possible, chains: [...confirmed, ...possible].map(chainOf) };
}
