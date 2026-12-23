// Study plan up to the exam date.
//
// Inputs: exam date, minutes a day, level of every topic, target score, difficulty and
// exam weight of topics, reviews already scheduled, energy.
//   • enough time   → "full": foundations first, every needed topic, long review tail
//   • not enough    → "priority": topics that give the most per minute, together with
//                     what they stand on; the rest is named as not fitting
// Reviews that do not fit into a day's minutes move to the next day, they are not lost.
// The plan is rebuilt from the real history, so finished lessons count and skipped ones
// come back by themselves.

import { GOAL_TARGETS, TOPICS, topicById } from "../data/graph";
import { addDays, dayDiff, isoDay, isSunday } from "./dates";
import { levelsOf, rootsOf, type Level } from "./evidence";
import type { State } from "./store";
import { newHistory, STEPS, type StepKind, type TopicHistory } from "./study";

export type ItemType = "learn" | StepKind;
export type PlanItem = { topicId: string; type: ItemType; minutes: number; carried?: boolean; done?: boolean };
export type PlanDay = { date: string; items: PlanItem[]; light: boolean; budget: number; final: boolean };
export type Strategy = "full" | "priority";
export type Plan = {
  days: PlanDay[];
  strategy: Strategy;
  daysLeft: number | null;
  /** first day without new topics */
  finalFrom: string | null;
  /** topics in the plan, in study order */
  topics: string[];
  /** needed for the goal but do not fit before the exam */
  dropped: string[];
  minutesNeeded: number;
  minutesAvailable: number;
};

export const MINUTES: Record<ItemType, number> = { learn: 15, review: 5, control: 10, delayed: 10 };
export const DEFAULT_MINUTES = 30;
const NO_DATE_HORIZON = 30;
const MAX_HORIZON = 300;
const REST_BUDGET = 10;
/** control + two reviews that every learnt topic brings with it */
const TAIL = MINUTES.control + 2 * MINUTES.review;

export type PlanInput = Pick<State, "answers" | "diagnostic" | "wellbeing" | "profile" | "history">;

export function energyLevel(state: Pick<State, "wellbeing">): "low" | "ok" {
  const last = state.wellbeing.slice(-3);
  if (!last.length) return "ok";
  return last.reduce((s, w) => s + w.value, 0) / last.length <= 2.4 ? "low" : "ok";
}

export function daysUntil(dateISO?: string, today = isoDay(new Date())) {
  return dateISO ? Math.max(0, dayDiff(today, dateISO)) : null;
}

/** Lessons a topic still needs. Harder topics and higher targets need more. */
export function lessonsFor(topicId: string, level: Level, target: number, h?: TopicHistory): number {
  if (h?.nextReviewAt || (h?.reviewCount ?? 0) > 0) return 0; // learnt, now in reviews
  if (level === "solid" && !h?.lessons) return 0;
  const base = level === "gap" ? 3 : level === "solid" ? 1 : 2;
  const hard = topicById(topicId).grade >= 9 ? 1 : 0;
  const high = target >= 35 ? 1 : 0;
  return Math.max(1, base + hard + high - (h?.lessons ?? 0));
}

function closure(ids: string[]): Set<string> {
  const out = new Set<string>();
  const visit = (id: string) => {
    if (out.has(id)) return;
    out.add(id);
    topicById(id).prereqs.forEach(visit);
  };
  ids.forEach(visit);
  return out;
}

export function buildPlan(state: PlanInput, today = isoDay(new Date())): Plan {
  const p = state.profile;
  const daysLeft = p?.examDate ? daysUntil(p.examDate, today) : null;
  const horizon = daysLeft === null ? NO_DATE_HORIZON : Math.min(MAX_HORIZON, daysLeft);
  if (horizon === 0) return { days: [], strategy: "full", daysLeft, finalFrom: null, topics: [], dropped: [], minutesNeeded: 0, minutesAvailable: 0 };
  const perDay = p?.minutesPerDay ?? DEFAULT_MINUTES;
  const target = p?.goal === "ent" ? p.targetScore : 25;
  const low = energyLevel(state) === "low";
  const levels = levelsOf(state.answers);
  const hist = state.history;

  // ── calendar ──
  const finalDays = !daysLeft ? 0 : daysLeft >= 90 ? 14 : daysLeft >= 30 ? 7 : daysLeft >= 10 ? 3 : daysLeft >= 4 ? 1 : 0;
  const days: PlanDay[] = Array.from({ length: horizon }, (_, i) => {
    const date = addDays(today, i);
    const light = low && i < 3;
    const eve = !!daysLeft && daysLeft >= 3 && i === horizon - 1;
    const budget = eve ? 0 : isSunday(date) ? Math.min(REST_BUDGET, perDay) : light ? Math.max(MINUTES.learn, Math.round(perDay / 2)) : perDay;
    return { date, items: [], light, budget, final: !!daysLeft && i >= horizon - finalDays };
  });
  const canLearn = (d: PlanDay) => !d.final && !isSunday(d.date) && d.budget >= MINUTES.learn;
  const minutesAvailable = days.filter(canLearn).reduce((s, d) => s + d.budget, 0);

  // ── which topics ──
  const candidates = p?.goal === "ent" ? TOPICS.map((t) => t.id) : [...closure(GOAL_TARGETS[p?.goal ?? "review"])];
  const lessons = (id: string) => lessonsFor(id, levels[id], target, hist[id]);
  const cost = (id: string) => (lessons(id) ? lessons(id) * MINUTES.learn + TAIL : 0);
  const weight = (id: string) => topicById(id).weight;
  const open = new Set(candidates.filter((id) => lessons(id) > 0));
  const total = candidates.reduce((s, id) => s + weight(id), 0);
  const share = p?.goal === "ent" ? Math.min(1, target / 50 + 0.2) : 1;
  const roots = rootsOf(levels).confirmed;

  /** A topic with everything unfinished below it, foundations first. */
  const bundle = (id: string, taken: Set<string>) => {
    const out: string[] = [];
    const visit = (x: string) => {
      if (taken.has(x) || out.includes(x) || !open.has(x)) return;
      topicById(x).prereqs.forEach(visit);
      out.push(x);
    };
    visit(id);
    return out;
  };
  const choose = (capacity: number, wantShare: number) => {
    const taken = new Set<string>();
    let covered = candidates.filter((id) => !open.has(id)).reduce((s, id) => s + weight(id), 0);
    let left = capacity;
    while (covered < total * wantShare - 1e-9) {
      const best = [...open]
        .filter((id) => !taken.has(id))
        .map((id) => {
          const ids = bundle(id, taken);
          const c = ids.reduce((s, x) => s + cost(x), 0);
          return { ids, c, value: ids.reduce((s, x) => s + weight(x) * (roots.includes(x) ? 1.5 : 1), 0) / c };
        })
        .filter((b) => b.c <= left)
        .sort((a, b) => b.value - a.value)[0];
      if (!best) break;
      best.ids.forEach((x) => taken.add(x));
      covered += best.ids.reduce((s, x) => s + weight(x), 0);
      left -= best.c;
    }
    return taken;
  };
  const wanted = choose(Infinity, share);
  const minutesNeeded = [...wanted].reduce((s, id) => s + cost(id), 0);
  const fits = minutesNeeded <= minutesAvailable;
  const strategy: Strategy = fits ? "full" : "priority";
  // With time to spare the rest of the topics follow; without it only the most useful stay.
  const chosen = fits ? new Set([...wanted, ...choose(minutesAvailable, 1)]) : choose(minutesAvailable, share);
  if (!chosen.size && open.size) {
    // not even one whole topic fits: at least start the most useful foundation
    const first = roots[0] ?? [...open].sort((a, b) => weight(b) - weight(a)).flatMap((id) => bundle(id, new Set()))[0];
    chosen.add(first);
  }
  const topics = fits ? inOrder(chosen, roots) : [...chosen];
  const dropped = [...wanted].filter((id) => !chosen.has(id));

  // ── day by day ──
  const queue = topics.map((id) => ({ id, left: lessons(id) }));
  const due = Object.values(hist)
    .filter((h) => h.nextReviewAt)
    .map((h) => ({ topicId: h.topicId, step: h.reviewCount, at: dayDiff(today, h.nextReviewAt!) }));
  const learntIds = () => [...new Set([...TOPICS.map((t) => t.id).filter((id) => levels[id] === "solid"), ...queue.filter((q) => !q.left).map((q) => q.id)])];
  let mix = 0;

  days.forEach((day, d) => {
    let budget = day.budget;
    const add = (topicId: string, type: ItemType, extra: Partial<PlanItem> = {}) => {
      day.items.push({ topicId, type, minutes: MINUTES[type], ...extra });
      budget -= MINUTES[type];
    };
    // what was already finished today counts towards today's minutes
    const doneToday = new Set<string>();
    if (d === 0) {
      for (const h of Object.values(hist)) {
        if (h.doneOn !== today) continue;
        doneToday.add(h.topicId);
        const type: ItemType = h.reviewCount > 0 ? STEPS[h.reviewCount - 1].kind : "learn";
        add(h.topicId, type, { done: true });
      }
    }
    const more = queue.some((q) => q.left > 0) && canLearn(day);
    // new material always keeps a part of the day
    const reserve = more && day.budget >= MINUTES.learn + 5 ? MINUTES.learn : 0;
    due.sort((a, b) => a.at - b.at || a.step - b.step);
    for (const r of [...due]) {
      if (r.at > d) break;
      const { kind } = STEPS[r.step];
      if (budget - MINUTES[kind] < reserve) continue; // carried over to the next day
      add(r.topicId, kind, r.at < d ? { carried: true } : {});
      due.splice(due.indexOf(r), 1);
      const next = r.step + 1;
      if (STEPS[next]) due.push({ topicId: r.topicId, step: next, at: d + STEPS[next].gap });
    }
    if (canLearn(day)) {
      const perTopic: Record<string, number> = {};
      while (budget >= MINUTES.learn) {
        const q = queue.find((x) => x.left > 0 && (perTopic[x.id] ?? 0) < 2 && !doneToday.has(x.id));
        if (!q) break;
        perTopic[q.id] = (perTopic[q.id] ?? 0) + 1;
        q.left--;
        add(q.id, "learn");
        if (!q.left) due.push({ topicId: q.id, step: 0, at: d + STEPS[0].gap });
      }
    }
    if (day.final && day.budget) {
      // last stretch: mixed practice of the topics that weigh most
      const ids = learntIds().sort((a, b) => weight(b) - weight(a));
      for (let k = 0; k < 4 && ids.length && budget >= MINUTES.review; k++) {
        const id = ids[mix++ % ids.length];
        if (!day.items.some((i) => i.topicId === id)) add(id, "review");
      }
    }
  });

  return { days, strategy, daysLeft, finalFrom: days.find((d) => d.final)?.date ?? null, topics, dropped, minutesNeeded, minutesAvailable };
}

/** Foundations before what stands on them; confirmed root gaps first. */
function inOrder(ids: Set<string>, roots: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    topicById(id).prereqs.forEach(visit);
    if (ids.has(id)) out.push(id);
  };
  [...roots, ...[...ids].sort((a, b) => topicById(b).weight - topicById(a).weight)].forEach(visit);
  return out;
}

export const historyOf = (h: Record<string, TopicHistory>, id: string) => h[id] ?? newHistory(id);
