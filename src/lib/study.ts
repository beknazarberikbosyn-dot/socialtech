// Per-topic history: what was studied, when the next step is due, how it went.
//
// After a topic is learnt it goes through fixed steps with growing pauses:
//   control test (+1 day) → review (+2) → review (+4) → delayed test (+7) → review (+16) → review (+30)
// The control and the delayed test use tasks the student has never seen.

import type { Level } from "./evidence";
import { addDays } from "./dates";

export type StepKind = "control" | "review" | "delayed";

export type TopicHistory = {
  topicId: string;
  lastStudiedAt: string | null;
  /** when STEPS[reviewCount] is due; null = still learning, or all steps are done */
  nextReviewAt: string | null;
  reviewCount: number;
  /** 0–100, estimate of the model */
  mastery: number;
  /** finished lessons since the topic was (re)opened */
  lessons: number;
  /** day of the last finished lesson or step */
  doneOn: string | null;
};

export const STEPS: { kind: StepKind; gap: number }[] = [
  { kind: "control", gap: 1 },
  { kind: "review", gap: 2 },
  { kind: "review", gap: 4 },
  { kind: "delayed", gap: 7 },
  { kind: "review", gap: 16 },
  { kind: "review", gap: 30 },
];

/** Different tasks that make up one lesson / one review. */
export const LESSON_TASKS = 5;
export const REVIEW_TASKS = 3;

export const newHistory = (topicId: string): TopicHistory => ({ topicId, lastStudiedAt: null, nextReviewAt: null, reviewCount: 0, mastery: 0, lessons: 0, doneOn: null });

export const stepOf = (h: TopicHistory | undefined): StepKind | null => (h?.nextReviewAt ? STEPS[h.reviewCount]?.kind ?? null : null);
export const isDue = (h: TopicHistory | undefined, today: string) => !!h?.nextReviewAt && h.nextReviewAt <= today;

function advance(h: TopicHistory, today: string): TopicHistory {
  const reviewCount = h.reviewCount + 1;
  return { ...h, reviewCount, nextReviewAt: STEPS[reviewCount] ? addDays(today, STEPS[reviewCount].gap) : null, doneOn: today, lastStudiedAt: today };
}

/** Called after every practice answer. `done` and `right` count today's different tasks on the topic. */
export function afterPractice(h: TopicHistory, x: { today: string; done: number; right: number; level: Level; mastery: number }): TopicHistory {
  const next = { ...h, lastStudiedAt: x.today, mastery: x.mastery };
  if (h.nextReviewAt) {
    if (stepOf(h) !== "review" || !isDue(h, x.today) || h.doneOn === x.today || x.done < REVIEW_TASKS) return next;
    // a review with many mistakes is repeated tomorrow
    return x.right * 3 >= x.done * 2 ? advance(next, x.today) : { ...next, nextReviewAt: addDays(x.today, 1), doneOn: x.today };
  }
  if (h.reviewCount > 0) return next; // the whole course is finished
  if (x.done >= LESSON_TASKS && h.doneOn !== x.today) {
    next.lessons = h.lessons + 1;
    next.doneOn = x.today;
  }
  if (next.lessons > 0 && x.level === "solid") next.nextReviewAt = addDays(x.today, STEPS[0].gap);
  return next;
}

/** After a control or delayed test. Failing either one reopens the topic. */
export function afterCheck(h: TopicHistory, passed: boolean, today: string): TopicHistory {
  if (passed) return advance(h, today);
  return { ...h, reviewCount: 0, nextReviewAt: null, lessons: 0, doneOn: today, lastStudiedAt: today };
}

export const CHECK_TASKS = [0, 0, 0, 1] as const;
export const CHECK_PASS = 3;

/** A later retest belongs to the current cycle only after its control. */
export function retention(checks: import("./classroom").Checks) {
  const { control, delayed } = checks;
  if (!control || control.total !== CHECK_TASKS.length) return "unverified";
  if (control.right < CHECK_PASS) return "practice";
  if (!delayed || delayed.total !== CHECK_TASKS.length || delayed.at <= control.at) return "waiting";
  return delayed.right >= CHECK_PASS ? "retained" : "practice";
}
