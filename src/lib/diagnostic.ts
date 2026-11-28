// Adaptive diagnostic over the knowledge graph.
//
// 1. Start from the goal's target topics (e.g. quadratic inequalities for ЕНТ).
// 2. Ask one medium task per topic.
// 3. Correct → topic is fine, move on. Wrong → push its prerequisites onto the
//    stack and test them next (depth-first walk DOWN the graph).
// 4. A failed topic whose prerequisites all passed is a ROOT GAP. The path from
//    the target down to it is the "bridge" the student has to rebuild.

import { TASKS, topicById, type Task } from "../data/graph";

export type DiagStep = { topicId: string; task: Task; parent: string | null };

export type DiagState = {
  stack: { topicId: string; parent: string | null }[];
  results: Record<string, boolean>;
  parents: Record<string, string | null>;
  asked: number;
  maxQuestions: number;
};

export function startDiagnostic(targets: string[], maxQuestions = 12): DiagState {
  return {
    stack: [...targets].reverse().map((t) => ({ topicId: t, parent: null })),
    results: {},
    parents: {},
    asked: 0,
    maxQuestions,
  };
}

function pickTask(topicId: string): Task | undefined {
  const pool = TASKS.filter((t) => t.topicId === topicId);
  return pool.find((t) => t.difficulty === 0) ?? pool[0];
}

export function nextStep(s: DiagState): DiagStep | null {
  if (s.asked >= s.maxQuestions) return null;
  while (s.stack.length) {
    const top = s.stack[s.stack.length - 1];
    if (top.topicId in s.results) {
      s.stack.pop();
      continue;
    }
    const task = pickTask(top.topicId);
    if (!task) {
      s.stack.pop();
      continue;
    }
    return { topicId: top.topicId, task, parent: top.parent };
  }
  return null;
}

export function answerStep(s: DiagState, step: DiagStep, correct: boolean): DiagState {
  const results = { ...s.results, [step.topicId]: correct };
  const parents = { ...s.parents, [step.topicId]: step.parent };
  const stack = s.stack.filter((x) => x.topicId !== step.topicId);
  if (!correct) {
    // Go down: test prerequisites we have not seen yet.
    for (const p of topicById(step.topicId).prereqs) {
      if (!(p in results)) stack.push({ topicId: p, parent: step.topicId });
    }
  }
  return { ...s, stack, results, parents, asked: s.asked + 1 };
}

export function summarize(s: DiagState) {
  const failed = Object.keys(s.results).filter((t) => !s.results[t]);
  const rootGaps = failed.filter((t) =>
    topicById(t).prereqs.every((p) => s.results[p] !== false)
  );
  const chains = rootGaps.map((g) => {
    const chain = [g];
    let cur = s.parents[g];
    while (cur) {
      chain.push(cur);
      cur = s.parents[cur];
    }
    return chain; // root gap → … → target
  });
  return { rootGaps, chains, failed };
}
