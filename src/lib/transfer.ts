import { genTask, taskKey } from "../data/gen";
import type { Task } from "../data/graph";

// Prefer a change of representation, then a new application at a different level.
export function transfer(source: Task, seen: Set<string>, seed: number) {
  let fallback: Task | undefined;
  for (let i = 0; i < 24; i++) {
    const next = genTask(source.topicId, ([0, 1, -1] as const)[i % 3], (seed + 7919 * i) % 1000000);
    if (taskKey(next) === taskKey(source) || seen.has(taskKey(next))) continue;
    if (!!source.pisa !== !!next.pisa) return next;
    if (next.difficulty !== source.difficulty) fallback ??= next;
  }
  return fallback;
}
