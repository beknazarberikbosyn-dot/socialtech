// Study plan up to the exam date.
// • Order: root gaps first, then the topics that depend on them (topological order),
//   then the remaining weak topics.
// • Spaced repetition: a topic studied on day d is reviewed on d+1, d+3, d+7.
// • Load follows wellbeing: low energy for the last days → lighter days, not scarier ones.

import { TOPICS, topicById } from "../data/graph";
import { levelOf } from "./mastery";
import type { State } from "./store";

export type PlanItem = { topicId: string; type: "learn" | "review" };
export type PlanDay = { date: string; items: PlanItem[]; light: boolean };

const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Topological order of the topics that need work (prereqs before dependents). */
export function studyOrder(state: Pick<State, "theta" | "diagnostic">): string[] {
  const roots = state.diagnostic?.rootGaps ?? [];
  const chainTopics = (state.diagnostic?.chains ?? []).flat();
  const weak = TOPICS.filter((t) => {
    const lvl = levelOf(state.theta[t.id]);
    return lvl === "gap" || lvl === "shaky";
  }).map((t) => t.id);

  const need = new Set([...roots, ...chainTopics, ...weak]);
  const order: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const p of topicById(id).prereqs) if (need.has(p)) visit(p);
    if (need.has(id)) order.push(id);
  };
  [...roots, ...chainTopics, ...weak].forEach(visit);
  return order;
}

export function energyLevel(state: Pick<State, "wellbeing">): "low" | "ok" {
  const last = state.wellbeing.slice(-3);
  if (!last.length) return "ok";
  const avg = last.reduce((s, w) => s + w.value, 0) / last.length;
  return avg <= 2.4 ? "low" : "ok";
}

export function buildPlan(state: Pick<State, "theta" | "diagnostic" | "wellbeing" | "profile">, days = 14): PlanDay[] {
  const order = studyOrder(state);
  const low = energyLevel(state) === "low";
  const perDay = low ? 2 : 3;
  const start = new Date();
  const out: PlanDay[] = Array.from({ length: days }, (_, i) => ({
    date: iso(addDays(start, i)),
    items: [],
    light: low && i < 3,
  }));

  let cursor = 0;
  for (let d = 0; d < days && cursor < order.length; d++) {
    // Leave one day a week for rest/review only.
    if (d % 7 === 6) continue;
    const learnToday = out[d].light ? 1 : 1 + (order.length - cursor > days - d ? 1 : 0);
    for (let k = 0; k < learnToday && cursor < order.length; k++) {
      const topicId = order[cursor++];
      out[d].items.push({ topicId, type: "learn" });
      for (const gap of [1, 3, 7]) {
        const r = d + gap;
        if (r < days && out[r].items.length < perDay) out[r].items.push({ topicId, type: "review" });
      }
    }
  }
  return out;
}

export function daysUntil(dateISO?: string) {
  if (!dateISO) return null;
  const ms = new Date(dateISO).getTime() - new Date(iso(new Date())).getTime();
  return Math.max(0, Math.round(ms / 86_400_000));
}
