// Shared by the server and the browser: everything the teacher panel shows is computed
// here from the students' answers, never from numbers a device reports about itself.

import { TOPICS } from "../data/graph.js";
import { levelsOf, rootsOf, type AnswerLike, type Level } from "./evidence.js";

export type Phase = "diag" | "practice" | "control" | "delayed";
export type ClassAnswer = AnswerLike & { id: string; phase?: Phase; checkId?: string };

export type Score = { right: number; total: number; at: string };
/** The three independent checks of a topic. */
export type Checks = { before?: Score; control?: Score; delayed?: Score };

export const CHECK_SIZE = 4;
export const CHECK_MIN = 3;
export const passed = (s: Score | undefined) => !!s && s.right >= CHECK_MIN;

export function checksOf(answers: ClassAnswer[]): Record<string, Checks> {
  const out: Record<string, Checks> = {};
  const runs: Record<string, ClassAnswer[]> = {};
  for (const a of [...answers].sort((x, y) => x.at.localeCompare(y.at))) {
    if (a.phase === "diag" || ((a.phase === "control" || a.phase === "delayed") && a.checkId)) {
      (runs[`${a.phase}|${a.topicId}|${a.checkId ?? ""}`] ??= []).push(a);
    }
  }
  for (const [key, list] of Object.entries(runs)) {
    const [phase, topicId] = key.split("|");
    const score: Score = { right: list.filter((a) => a.correct).length, total: list.length, at: list[list.length - 1].at };
    const c = (out[topicId] ??= {});
    if (phase === "diag") {
      if (!c.before || score.at < c.before.at) c.before = score; // the first diagnostic is the "before"
    } else if (score.total >= CHECK_SIZE) {
      const k = phase as "control" | "delayed";
      if (!c[k] || score.at > c[k]!.at) c[k] = score;
    }
  }
  return out;
}

export type StudentView = { id: string; name: string; levels: Record<string, Level>; answered: number; lastAt: string | null; checks: Record<string, Checks> };

export function studentView(id: string, name: string, answers: ClassAnswer[]): StudentView {
  return {
    id,
    name,
    levels: levelsOf(answers),
    answered: answers.length,
    lastAt: answers.reduce<string | null>((m, a) => (!m || a.at > m ? a.at : m), null),
    checks: checksOf(answers),
  };
}

export type Group = { kind: "root" | "possible" | "clarify" | "ready" | "unchecked"; topicId: string | null; students: string[] };

/**
 * Study groups for one lesson: every student goes to exactly one group.
 * Students share a group when the same missing foundation holds them back.
 */
export function groupsOf(students: Pick<StudentView, "id" | "levels">[]): Group[] {
  const roots = new Map(students.map((s) => [s.id, rootsOf(s.levels)]));
  const freq: Record<string, number> = {};
  for (const r of roots.values()) for (const t of r.confirmed.length ? r.confirmed : r.possible) freq[t] = (freq[t] ?? 0) + 1;
  const best = (ids: string[]) => [...ids].sort((a, b) => freq[b] - freq[a] || TOPICS.findIndex((t) => t.id === a) - TOPICS.findIndex((t) => t.id === b))[0];
  const groups = new Map<string, Group>();
  for (const s of students) {
    const r = roots.get(s.id)!;
    const seen = Object.values(s.levels);
    const kind: Group["kind"] = r.confirmed.length ? "root" : r.possible.length ? "possible" : seen.every((l) => l === "unknown") ? "unchecked" : seen.includes("shaky") ? "clarify" : "ready";
    const topicId = kind === "root" ? best(r.confirmed) : kind === "possible" ? best(r.possible) : null;
    const key = `${kind}|${topicId}`;
    const g = groups.get(key) ?? { kind, topicId, students: [] };
    g.students.push(s.id);
    groups.set(key, g);
  }
  const order = ["root", "possible", "clarify", "ready", "unchecked"];
  return [...groups.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || b.students.length - a.students.length);
}

export type Weekly = { active: number; answers: number; controls: number; topics: { topicId: string; up: number; down: number }[] };

/** What changed in the last seven days: the state of every topic now and a week ago. */
export function weekly(all: { answers: ClassAnswer[] }[], now = Date.now()): Weekly {
  const from = new Date(now - 7 * 86_400_000).toISOString();
  const w: Weekly = { active: 0, answers: 0, controls: 0, topics: [] };
  const up: Record<string, number> = {};
  const down: Record<string, number> = {};
  for (const { answers } of all) {
    const fresh = answers.filter((a) => a.at >= from);
    if (!fresh.length) continue;
    w.active++;
    w.answers += fresh.length;
    w.controls += Object.values(checksOf(fresh)).filter((c) => passed(c.control)).length;
    const before = levelsOf(answers.filter((a) => a.at < from));
    // a topic first checked this week is compared with its diagnostic, so a right answer
    // in the very first check does not look like progress
    const first = levelsOf(answers.filter((a) => a.phase === "diag"));
    for (const { id } of TOPICS) if (before[id] === "unknown") before[id] = first[id];
    const after = levelsOf(answers);
    for (const { id } of TOPICS) {
      if (before[id] !== "solid" && before[id] !== "unknown" && after[id] === "solid") up[id] = (up[id] ?? 0) + 1;
      if (before[id] === "solid" && after[id] !== "solid") down[id] = (down[id] ?? 0) + 1;
    }
  }
  w.topics = TOPICS.map((t) => ({ topicId: t.id, up: up[t.id] ?? 0, down: down[t.id] ?? 0 }))
    .filter((t) => t.up || t.down)
    .sort((a, b) => b.up + b.down - (a.up + a.down));
  return w;
}

export type Assignment = {
  id: string;
  topicId: string;
  /** how many different tasks to solve */
  count: number;
  /** YYYY-MM-DD or null */
  due: string | null;
  createdAt: string;
  /** null = the whole class */
  students: string[] | null;
  /** a task written by the teacher instead of the built-in ones */
  custom?: { id: string; text: string; answer: number; hint: string };
};

export function progressOf(a: Assignment, answers: ClassAnswer[]): { done: number; right: number; total: number } {
  const mine = answers.filter((x) => x.topicId === a.topicId && x.at >= a.createdAt && (!a.custom || x.taskId === a.custom.id));
  const done = new Set(mine.map((x) => x.taskId));
  const right = new Set(mine.filter((x) => x.correct).map((x) => x.taskId));
  const total = a.custom ? 1 : a.count;
  return { done: Math.min(total, done.size), right: Math.min(total, right.size), total };
}

export type ClassPanel = {
  code: string;
  name: string;
  students: (StudentView & { joinedAt: string })[];
  assignments: (Assignment & { done: Record<string, number> })[];
  weekly: Weekly;
  /** class averages; a day with fewer than five answers is not shown */
  wellbeing: { day: string; avg: number }[];
  /** topics confirmed by a control test, whole class */
  closed: number;
};
