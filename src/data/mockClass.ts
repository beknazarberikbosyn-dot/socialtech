// Synthetic class 9A (20 made-up students) for the teacher panel demo.
// Only ANSWERS are invented here. Everything the panel shows about them (states, roots,
// groups, weekly changes, checks) is computed by the same code as for a real class.

import { CHECK_SIZE, checksOf, passed, progressOf, studentView, weekly, type Assignment, type ClassAnswer, type ClassPanel, type Phase } from "../lib/classroom";
import type { Level } from "../lib/evidence";
import { TOPICS } from "./graph";

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  "Айгерим", "Нурсултан", "Дания", "Ерасыл", "Аружан", "Бекзат", "Мадина", "Алихан", "Жансая", "Темирлан",
  "Камила", "Санжар", "Асель", "Даулет", "Томирис", "Ильяс", "Акбота", "Мирас", "Сабина", "Арман",
];
const DAY = 86_400_000;

function demoAnswers(now: number): { id: string; name: string; answers: ClassAnswer[] }[] {
  const rand = mulberry32(2026);
  return NAMES.map((name, i) => {
    const id = `s${i + 1}`;
    const answers: ClassAnswer[] = [];
    const put = (topicId: string, d: number, correct: boolean, daysAgo: number, phase: Phase, checkId?: string) =>
      answers.push({ id: `${id}-${answers.length}`, taskId: `g.${topicId}.${d + 1}.${i * 100 + answers.length}`, topicId, d, correct, hintsUsed: 0, at: new Date(now - daysAgo * DAY + answers.length * 60_000).toISOString(), phase, checkId });

    const start = 9 + Math.floor(rand() * 8);
    const skill = 0.55 + rand() * 0.4;
    // The story: many students miss fractions, and what stands on fractions shakes too.
    const noFractions = i % 5 !== 0 && i % 7 !== 3 && i < 18;
    const level: Record<string, Level> = {};
    for (const t of TOPICS) {
      const weakBase = t.prereqs.some((p) => level[p] === "gap");
      const x = rand();
      let l: Level = weakBase ? (x < 0.75 ? "gap" : "shaky") : x < skill ? "solid" : x < skill + 0.12 ? "shaky" : "gap";
      if (t.id === "fractions") l = noFractions ? "gap" : "solid";
      if (["negatives", "expressions"].includes(t.id) && l === "gap") l = "solid";
      if (t.grade >= 9 && rand() < 0.45) l = "unknown";
      if (i === 19) l = "unknown"; // joined, has not started yet
      level[t.id] = l;
      const run = `${id}-diag`;
      if (l === "solid") [0, 1].forEach((d) => put(t.id, d, true, start, "diag", run));
      if (l === "gap") [0, 0].forEach((d) => put(t.id, d, false, start, "diag", run));
      if (l === "shaky") [true, false, false].forEach((ok, k) => put(t.id, k === 1 ? 1 : 0, ok, start, "diag", run));
    }
    // This week some students worked on fractions; most of them passed the control test.
    if (noFractions && i % 3 === 1) {
      [-1, 0, 0, 1, 1].forEach((d) => put("fractions", d, true, 4, "practice"));
      const right = i === 13 ? 2 : i % 2 ? 4 : 3;
      Array.from({ length: CHECK_SIZE }, (_, k) => put("fractions", k === 3 ? 1 : 0, k < right, 2, "control", `${id}-ctl`));
    }
    // and two let an old topic slip
    if (i === 0 || i === 5) [0, 0].forEach((d) => put("negatives", d, false, 3, "practice"));
    return { id, name, answers };
  });
}

/** Demo class in exactly the shape the server returns. `me` adds this device's own answers. */
export function demoPanel(me: { name: string; answers: ClassAnswer[] } | null, now = Date.now()): ClassPanel {
  const rand = mulberry32(7);
  const all = [...(me?.answers.length ? [{ id: "me", name: me.name, answers: me.answers }] : []), ...demoAnswers(now)];
  const iso = (daysAgo: number) => new Date(now - daysAgo * DAY).toISOString();
  const assignment: Assignment = { id: "demo", topicId: "fractions", count: 5, due: iso(-3).slice(0, 10), createdAt: iso(6), students: null };
  return {
    code: "ДЕМО",
    name: "9А",
    students: all.map((s) => ({ ...studentView(s.id, s.name, s.answers), joinedAt: iso(20) })),
    assignments: [{ ...assignment, done: Object.fromEntries(all.map((s) => [s.id, progressOf(assignment, s.answers).done])) }],
    weekly: weekly(all, now),
    // stress rises before the mock exam
    wellbeing: Array.from({ length: 14 }, (_, i) => ({ day: iso(13 - i).slice(5, 10), avg: +(3.9 - (i > 8 ? (i - 8) * 0.18 : 0) + (rand() - 0.5) * 0.3).toFixed(1) })),
    closed: all.reduce((n, s) => n + Object.values(checksOf(s.answers)).filter((c) => passed(c.control)).length, 0),
  };
}
