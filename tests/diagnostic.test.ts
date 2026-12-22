import { describe, expect, it } from "vitest";
import { GOAL_TARGETS, topicById } from "../src/data/graph";
import { answerStep, MAX_QUESTIONS, nextDifficulty, nextStep, startDiagnostic, summarize, type DiagState } from "../src/lib/diagnostic";
import { evidenceOf, rootsOf, verdict } from "../src/lib/evidence";

type Rule = (topicId: string, nth: number) => boolean;
function run(targets: string[], rule: Rule, max = MAX_QUESTIONS, seed = 5, seen: string[] = []) {
  let s: DiagState = startDiagnostic(targets, seen, seed, max);
  const log: { topicId: string; id: string; d: number }[] = [];
  for (let step = nextStep(s); step; step = nextStep(s)) {
    log.push({ topicId: step.topicId, id: step.task.id, d: step.task.difficulty });
    s = answerStep(s, step, rule(step.topicId, step.nth));
  }
  return { s, log, ...summarize(s) };
}
const missing = (bad: string[]): Rule => (id) => !bad.includes(id);
/** everything that stands on fractions, plus fractions */
const noFractions = missing(["fractions", "percent", "ratio", "linear-eq", "probability", "stats", "word-problems", "linear-func", "lin-ineq", "quadratic-eq", "systems", "progressions", "quadratic-ineq"]);

describe("verdict: four states", () => {
  const ok = (d = 0) => ({ d, ok: true });
  const no = (d = 0) => ({ d, ok: false });
  it("one answer proves nothing", () => {
    expect(verdict([])).toBe("unknown");
    expect(verdict([ok()])).toBe("shaky");
    expect(verdict([no()])).toBe("shaky");
  });
  it("two agreeing answers do", () => {
    expect(verdict([ok(), ok(1)])).toBe("solid");
    expect(verdict([no(), no()])).toBe("gap");
  });
  it("easy tasks do not prove mastery and hard ones do not prove a gap", () => {
    expect(verdict([ok(-1), ok(-1), ok(-1)])).toBe("shaky");
    expect(verdict([no(1), no(1), no(1)])).toBe("shaky");
  });
  it("the latest answers count", () => expect(verdict([no(), no(), ok(), ok(), ok(1)])).toBe("solid"));
  it("answers with hints and repeats of the same task are not evidence", () => {
    const a = (taskId: string, correct: boolean, hintsUsed: number, at: string) => ({ taskId, topicId: "percent", correct, hintsUsed, at });
    const ev = evidenceOf([a("pc1", false, 0, "2026-01-01"), a("pc1", true, 0, "2026-01-02"), a("pc2", true, 2, "2026-01-03"), a("pc3", true, 0, "2026-01-04")]);
    expect(ev.percent).toEqual([{ d: -1, ok: false }, { d: 1, ok: true }]);
  });
});

describe("adaptive confirmation", () => {
  it("right → harder; wrong → another task; disagreement → one more; then stop", () => {
    expect(nextDifficulty([])).toBe(0);
    expect(nextDifficulty([{ d: 0, ok: true }])).toBe(1);
    expect(nextDifficulty([{ d: 0, ok: false }])).toBe(0);
    expect(nextDifficulty([{ d: 0, ok: true }, { d: 1, ok: false }])).toBe(0);
    expect(nextDifficulty([{ d: 0, ok: true }, { d: 1, ok: true }])).toBeNull();
    expect(nextDifficulty([{ d: 0, ok: false }, { d: 0, ok: false }])).toBeNull();
    expect(nextDifficulty([{ d: 0, ok: true }, { d: 1, ok: false }, { d: 0, ok: true }])).toBeNull();
  });
  it("one slip does not send a strong student down", () => {
    const r = run(["quadratic-ineq"], (_, nth) => nth !== 1);
    expect(r.status).toEqual({ "quadratic-ineq": "solid" });
    expect(r.log).toHaveLength(3);
  });
  it("a strong student gets only two questions per topic", () => {
    const r = run(GOAL_TARGETS.ent, () => true);
    expect(r.log).toHaveLength(GOAL_TARGETS.ent.length * 2);
    expect(r.rootGaps).toEqual([]);
  });
});

describe("root gaps", () => {
  it("finds fractions under quadratic inequalities and proves its base", () => {
    const r = run(GOAL_TARGETS.ent, noFractions);
    expect(r.rootGaps).toContain("fractions");
    expect(r.status.fractions).toBe("gap");
    const chain = r.chains.find((c) => c[0] === "fractions")!;
    for (let i = 1; i < chain.length; i++) expect(topicById(chain[i]).prereqs).toContain(chain[i - 1]);
  });
  it("a gap over a checked base is confirmed, over an unchecked one only possible", () => {
    expect(rootsOf({ percent: "gap", fractions: "solid" })).toEqual({ confirmed: ["percent"], possible: [] });
    expect(rootsOf({ percent: "gap" })).toEqual({ confirmed: [], possible: ["percent"] });
    expect(rootsOf({ percent: "gap", fractions: "shaky" })).toEqual({ confirmed: [], possible: ["percent"] });
    expect(rootsOf({ percent: "gap", fractions: "gap" })).toEqual({ confirmed: ["fractions"], possible: [] });
  });
  it("when questions run out, the topics below stay unchecked and nothing is confirmed", () => {
    const r = run(["quadratic-ineq"], () => false, 2);
    expect(r.rootGaps).toEqual([]);
    expect(r.possible).toEqual(["quadratic-ineq"]);
    expect(r.status).toMatchObject({ "quadratic-ineq": "gap", "quadratic-eq": "unknown", "lin-ineq": "unknown" });
  });
  it("never confirms a root whose prerequisites are not all mastered", () => {
    for (let seed = 0; seed < 300; seed++) {
      let x = seed + 1;
      const r = run(GOAL_TARGETS.ent, () => ((x = (x * 48271) % 2147483647) % 100) < 55, MAX_QUESTIONS, seed);
      for (const g of r.rootGaps) for (const p of topicById(g).prereqs) expect(r.status[p]).toBe("solid");
      expect(r.log.length).toBeLessThanOrEqual(MAX_QUESTIONS);
      expect(new Set(r.log.map((l) => l.id)).size).toBe(r.log.length);
    }
  });
});

it("a second run asks different tasks", () => {
  const a = run(GOAL_TARGETS.ent, noFractions);
  const b = run(GOAL_TARGETS.ent, noFractions, MAX_QUESTIONS, 99, a.s.seen);
  expect(b.log.filter((l) => a.log.some((x) => x.id === l.id))).toEqual([]);
});
