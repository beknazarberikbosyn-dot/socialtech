import { describe, expect, it } from "vitest";
import { TOPICS, topicById } from "../src/data/graph";
import { freshTask, genTask, seenKeys, taskKey, type Difficulty } from "../src/data/gen";
import { checksOf, type Phase } from "../src/lib/classroom";
import { addDays, dayDiff, isoDay } from "../src/lib/dates";
import { levelsOf } from "../src/lib/evidence";
import { buildPlan, MINUTES, type PlanInput } from "../src/lib/plan";
import { getState, migrate, withAnswer, withCheck, type AnswerLog, type State } from "../src/lib/store";
import { afterCheck, afterPractice, CHECK_TASKS, newHistory, stepOf, STEPS } from "../src/lib/study";

const TODAY = "2026-02-02"; // Monday
let n = 0;
const ans = (topicId: string, ok: boolean, d: Difficulty = 0): AnswerLog => {
  n++;
  return { id: `a${n}`, taskId: `g.${topicId}.${d + 1}.${n}`, topicId, correct: ok, d, hintsUsed: 0, at: "2026-02-01T10:00:00.000Z", synced: false, phase: "diag", checkId: "x" };
};
const know = (id: string) => [ans(id, true), ans(id, true, 1)];
const miss = (id: string) => [ans(id, false), ans(id, false)];
const input = (over: Partial<PlanInput> & { exam?: number; min?: number; target?: number } = {}): PlanInput => ({
  answers: [...know("negatives"), ...miss("fractions"), ...miss("linear-eq"), ...miss("quadratic-ineq")],
  diagnostic: null,
  wellbeing: [],
  history: {},
  profile: { name: "A", grade: 10, goal: "ent", targetScore: over.target ?? 30, examDate: over.exam === undefined ? "" : addDays(TODAY, over.exam), school: "", createdAt: "", minutesPerDay: over.min ?? 30 },
  ...over,
});
const learnt = (p: ReturnType<typeof buildPlan>) => p.days.flatMap((d) => d.items.filter((i) => i.type === "learn").map((i) => i.topicId));

describe("plan depends on the exam date", () => {
  const long = buildPlan(input({ exam: 120 }), TODAY);
  const short = buildPlan(input({ exam: 14 }), TODAY);
  it("runs up to the exam", () => {
    expect(long.days).toHaveLength(120);
    expect(short.days).toHaveLength(14);
  });
  it("120 days: all topics, foundations first; 14 days: the most useful ones, the rest is named", () => {
    expect(long.strategy).toBe("full");
    expect(long.dropped).toEqual([]);
    expect(short.strategy).toBe("priority");
    expect(short.dropped.length).toBeGreaterThan(0);
    expect(short.topics.length).toBeLessThan(long.topics.length);
    expect(short.minutesNeeded).toBeGreaterThan(short.minutesAvailable);
  });
  it("never puts a topic before an unfinished foundation from the same plan", () => {
    for (const p of [long, short]) p.topics.forEach((id, i) => topicById(id).prereqs.forEach((q) => expect(p.topics.indexOf(q)).toBeLessThan(i)));
  });
  it("starts with the root gap", () => expect(long.topics[0]).toBe("fractions"));
  it("keeps the last days free of new topics and the eve free of everything", () => {
    for (const p of [long, short]) {
      expect(p.days.filter((d) => d.final).every((d) => d.items.every((i) => i.type !== "learn"))).toBe(true);
      expect(p.days[p.days.length - 1].items).toEqual([]);
      expect(p.days.filter((d) => d.final && d.items.length).length).toBeGreaterThan(0);
    }
  });
  it("works on the exam day and without a date", () => {
    expect(buildPlan(input({ exam: 1 }), TODAY).days).toHaveLength(1);
    expect(buildPlan(input({ exam: 0 }), TODAY).days).toEqual([]);
    expect(buildPlan(input({ exam: -1 }), TODAY).days).toEqual([]);
    expect(buildPlan(input(), TODAY).days).toHaveLength(30);
    expect(buildPlan(input(), TODAY).daysLeft).toBeNull();
  });
});

describe("plan depends on time and target", () => {
  it("never exceeds the minutes of the day", () => {
    for (const min of [15, 30, 45, 90])
      for (const exam of [5, 14, 40, 120])
        for (const d of buildPlan(input({ exam, min }), TODAY).days) {
          const used = d.items.reduce((s, i) => s + i.minutes, 0);
          expect(used).toBeLessThanOrEqual(d.budget);
          expect(d.budget).toBeLessThanOrEqual(min);
        }
  });
  it("more time a day covers more topics", () => {
    const t = (min: number) => buildPlan(input({ exam: 30, min }), TODAY).topics.length;
    expect(t(60)).toBeGreaterThan(t(15));
  });
  it("a higher target needs more work", () => {
    const need = (target: number) => buildPlan(input({ exam: 200, target }), TODAY).minutesNeeded;
    expect(need(45)).toBeGreaterThan(need(15));
  });
  it("a tired student gets half the minutes", () => {
    const tired = input({ exam: 60, min: 60, wellbeing: [{ date: TODAY, value: 1 }] });
    expect(buildPlan(tired, TODAY).days[0]).toMatchObject({ light: true, budget: 30 });
  });
});

describe("reviews", () => {
  const due = (id: string, at: string, reviewCount = 1) => ({ ...newHistory(id), nextReviewAt: at, reviewCount, lessons: 2 });
  it("skipped reviews are carried over, not lost", () => {
    const ids = ["negatives", "expressions", "sqrt", "percent", "ratio", "stats"];
    const p = buildPlan(input({ exam: 60, min: 15, history: Object.fromEntries(ids.map((id) => [id, due(id, addDays(TODAY, -3))])) }), TODAY);
    const first = (id: string) => p.days.findIndex((d) => d.items.some((i) => i.topicId === id && i.type === "review"));
    expect(ids.every((id) => first(id) >= 0)).toBe(true);
    expect(new Set(ids.map(first)).size).toBeGreaterThan(1);
    expect(p.days[1].items.some((i) => i.carried)).toBe(true);
  });
  it("uses the date stored for the topic", () => {
    const p = buildPlan(input({ exam: 60, history: { sqrt: due("sqrt", addDays(TODAY, 9)) } }), TODAY);
    expect(p.days.findIndex((d) => d.items.some((i) => i.topicId === "sqrt"))).toBe(9);
  });
  it("finished lessons are not planned again and count towards today", () => {
    const before = learnt(buildPlan(input({ exam: 120 }), TODAY)).filter((x) => x === "fractions").length;
    const p = buildPlan(input({ exam: 120, history: { fractions: { ...newHistory("fractions"), lessons: 1, doneOn: TODAY, lastStudiedAt: TODAY } } }), TODAY);
    expect(p.days[0].items[0]).toMatchObject({ topicId: "fractions", done: true });
    expect(p.days.slice(1).flatMap((d) => d.items).filter((i) => i.topicId === "fractions" && i.type === "learn")).toHaveLength(before - 1);
  });
  it("every learnt topic gets a control test the next days", () => {
    const p = buildPlan(input({ exam: 120 }), TODAY);
    for (const id of p.topics) expect(p.days.some((d) => d.items.some((i) => i.topicId === id && i.type === "control")), id).toBe(true);
  });
});

describe("topic history", () => {
  it("a topic goes to the control test only after a lesson AND confirmed mastery", () => {
    let h = newHistory("percent");
    h = afterPractice(h, { today: TODAY, done: 4, right: 4, level: "solid", mastery: 60 });
    expect(h.nextReviewAt).toBeNull();
    h = afterPractice(h, { today: TODAY, done: 5, right: 4, level: "shaky", mastery: 60 });
    expect(h).toMatchObject({ lessons: 1, nextReviewAt: null });
    h = afterPractice(h, { today: TODAY, done: 6, right: 5, level: "solid", mastery: 65 });
    expect(h).toMatchObject({ lessons: 1, nextReviewAt: addDays(TODAY, 1), reviewCount: 0 });
    expect(stepOf(h)).toBe("control");
  });
  it("walks through all steps with growing pauses", () => {
    let h = { ...newHistory("percent"), lessons: 1, nextReviewAt: TODAY };
    for (let i = 0; i < STEPS.length; i++) {
      const today = h.nextReviewAt!;
      expect(stepOf(h)).toBe(STEPS[i].kind);
      h = (STEPS[i].kind === "review" ? afterPractice(h, { today, done: 3, right: 3, level: "solid", mastery: 70 }) : afterCheck(h, true, today)) as typeof h;
      expect(h.nextReviewAt).toBe(STEPS[i + 1] ? addDays(today, STEPS[i + 1].gap) : null);
    }
    expect(h.reviewCount).toBe(STEPS.length);
  });
  it("a weak review is repeated tomorrow; a failed test reopens the topic", () => {
    const h = { ...newHistory("percent"), lessons: 1, reviewCount: 1, nextReviewAt: TODAY };
    expect(afterPractice(h, { today: TODAY, done: 3, right: 1, level: "gap", mastery: 40 })).toMatchObject({ reviewCount: 1, nextReviewAt: addDays(TODAY, 1) });
    expect(afterCheck({ ...h, reviewCount: 3 }, false, TODAY)).toMatchObject({ reviewCount: 0, nextReviewAt: null, lessons: 0 });
  });
});

describe("state after answers", () => {
  const base = (): State => ({ ...getState(), answers: [], theta: {}, history: {}, closedGaps: [] });
  const solve = (s: State, topicId: string, d: Difficulty, ok = true, phase: Phase = "practice", hints = 0, checkId?: string): State => {
    const task = freshTask(topicId, d, seenKeys(s.answers.map((a) => a.taskId)), s.answers.length * 17);
    return { ...s, ...withAnswer(s, { task, correct: ok, raw: ok ? String(task.answer) : "x", hintsUsed: hints, phase, checkId }) };
  };
  it("right answers with hints do not close a gap", () => {
    let s = base();
    for (let i = 0; i < 8; i++) s = solve(s, "fractions", 0, true, "practice", 2);
    expect(levelsOf(s.answers).fractions).toBe("unknown");
    expect(s.closedGaps).toEqual([]);
    expect(s.history.fractions.nextReviewAt).toBeNull();
  });
  it("a gap is closed by the control test and reopened by a failed delayed one", () => {
    let s = base();
    for (let i = 0; i < 5; i++) s = solve(s, "fractions", 0);
    expect(stepOf(s.history.fractions)).toBe("control");
    expect(s.closedGaps).toEqual([]);
    s = { ...s, ...withCheck(s, "fractions", 3) };
    expect(s.closedGaps).toEqual(["fractions"]);
    s = { ...s, ...withCheck(s, "fractions", 1) };
    expect(s.closedGaps).toEqual([]);
  });
  it("the three checks use different tasks", () => {
    let s = base();
    s = solve(solve(s, "fractions", 0, false, "diag", 0, "d1"), "fractions", 0, false, "diag", 0, "d1");
    for (let i = 0; i < 5; i++) s = solve(s, "fractions", 0);
    for (const phase of ["control", "delayed"] as const) for (const d of CHECK_TASKS) s = solve(s, "fractions", d, true, phase, 0, phase);
    const keys = [...seenKeys(s.answers.map((a) => a.taskId))];
    expect(keys).toHaveLength(s.answers.length);
    expect(checksOf(s.answers).fractions).toMatchObject({ before: { right: 0, total: 2 }, control: { right: 4, total: 4 }, delayed: { right: 4, total: 4 } });
  });
  it("an interrupted test does not count", () => {
    let s = base();
    for (let i = 0; i < 3; i++) s = solve(s, "fractions", 0, true, "control", 0, "c1");
    expect(checksOf(s.answers).fractions?.control).toBeUndefined();
  });
});

it("old data: unverified statuses are taken back", () => {
  const s = migrate({ closedGaps: ["fractions"], answers: [{ ...ans("fractions", true), synced: true }], diagnostic: { at: "", rootGaps: ["fractions"], chains: [["fractions"]], asked: 9 } as never });
  expect(s).toMatchObject({ closedGaps: [], diagnostic: { rootGaps: [], possible: ["fractions"] } });
  expect(s.answers[0].synced).toBe(false);
});

it("dates are calendar days", () => {
  expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  expect(dayDiff("2026-02-02", "2026-06-10")).toBe(128);
  expect(isoDay(new Date(2026, 0, 5, 1))).toBe("2026-01-05");
  expect(TOPICS.length * genTask("sqrt", 0, 1).hints.length).toBe(54);
  expect(MINUTES.learn).toBe(15);
  expect(taskKey(genTask("sqrt", 0, 1))).toBeTruthy();
});
