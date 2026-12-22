import { describe, expect, it } from "vitest";
import { TASKS, TOPICS } from "../src/data/graph";
import { freshTask, genTask, seenKeys, taskById, taskKey, type Difficulty } from "../src/data/gen";
import { isCorrect, parseNumber } from "../src/lib/tasks";

const D: Difficulty[] = [-1, 0, 1];
const N = 400;

describe("task generator", () => {
  it("makes valid tasks in three languages for every topic and level", () => {
    for (const { id } of TOPICS)
      for (const d of D)
        for (let seed = 0; seed < N; seed++) {
          const t = genTask(id, d, seed);
          const where = `${t.id}: ${t.text.ru}`;
          for (const l of ["ru", "kk", "en"] as const) expect(t.text[l], where).not.toMatch(/undefined|NaN|\{|Infinity/);
          expect(t.hints).toHaveLength(3);
          expect(Number.isFinite(t.answer), where).toBe(true);
          expect(t.explanation.ru, where).not.toMatch(/undefined|NaN|Infinity/);
          if (t.kind === "choice") {
            expect(new Set(t.choices).size, where).toBe(4);
            expect(t.answer).toBeGreaterThanOrEqual(0);
          } else {
            // the answer can be typed: at most three decimals, or a fraction is allowed
            const short = Math.abs(t.answer * 1000 - Math.round(t.answer * 1000)) < 1e-6;
            expect(short, where).toBe(true);
          }
        }
  });

  it("has enough different tasks for the diagnostic, lessons and both tests", () => {
    for (const { id } of TOPICS) for (const d of D) expect(new Set(Array.from({ length: N }, (_, s) => taskKey(genTask(id, d, s)))).size, `${id} ${d}`).toBeGreaterThanOrEqual(15);
  });

  it("counts people in whole numbers", () => {
    for (let s = 0; s < N; s++) expect(genTask("percent", 1, s).text.ru).not.toContain(",5");
  });

  it("rebuilds a task from its id and refuses broken ids", () => {
    const t = genTask("percent", 1, 77);
    expect(taskById(t.id)).toEqual(t);
    expect(taskById("fr1")).toBe(TASKS.find((x) => x.id === "fr1"));
    for (const bad of ["g.nope.1.1", "g.percent.5.1", "g.percent.1.x", "g.percent.1", "zzz"]) expect(taskById(bad)).toBeUndefined();
  });

  it("does not repeat a task the student has seen", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      const t = freshTask("fractions", 0, seen, i * 13);
      expect(seen.has(taskKey(t))).toBe(false);
      seen.add(taskKey(t));
    }
    expect(seenKeys(["fr1", "g.percent.1.5"]).size).toBe(2);
  });

  // independent solutions, written separately from the templates
  it.each([
    ["linear-eq", 0, /(\d+) − (\d+)x = ([−\d]+)/, (m: number[]) => (m[1] - m[3]) / m[2]],
    ["linear-eq", 1, /(\d+)\(x − (\d+)\) = (\d*)x/, (m: number[]) => (m[1] * m[2]) / (m[1] - (m[3] || 1))],
    ["percent", 0, /стоила (\d+) ₸. Скидка (\d+)%/, (m: number[]) => m[1] * (1 - m[2] / 100)],
    ["stats", 1, /получил (\d+) и (\d+) балл.*стало (\d+)/, (m: number[]) => 3 * m[3] - m[1] - m[2]],
    ["r-interpret", 0, /ед[уе]т (\d+) учени[а-я]+. В одном автобусе (\d+)/, (m: number[]) => Math.ceil(m[1] / m[2])],
    ["r-find", 1, /по (\d+) ₸, всё сверх 100 кВт·ч — по (\d+) ₸. Счётчик: было (\d+), стало (\d+)/, (m: number[]) => 100 * m[1] + (m[4] - m[3] - 100) * m[2]],
    ["fractions", 1, /\((\d+)\/(\d+)\) : \((\d+)\/(\d+)\)/, (m: number[]) => m[1] / m[2] / (m[3] / m[4])],
    ["progressions", 1, /член № (\d+) равен (\d+), член № (\d+) равен (\d+)/, (m: number[]) => (m[4] - m[2]) / (m[3] - m[1])],
    ["systems", 1, /3x \+ 2y = (\d+), 5x − 2y = ([−\d]+)/, (m: number[]) => (m[1] - (3 * (m[1] + m[2])) / 8) / 2],
  ] as const)("%s %i agrees with an independent solution", (id, d, re, solve) => {
    for (let seed = 0; seed < 100; seed++) {
      const t = genTask(id, d as Difficulty, seed);
      const m = re.exec(t.text.ru);
      expect(m, t.text.ru).toBeTruthy();
      const nums = [0, ...m!.slice(1).map((x) => Number(x.replace("−", "-")))];
      expect(t.answer, t.text.ru).toBeCloseTo(solve(nums), 6);
    }
  });

  it("the last suitable bus really is the last one", () => {
    for (let seed = 0; seed < 100; seed++) {
      const t = genTask("r-find", 0, seed);
      const [list, rest] = t.text.ru.split("В пути");
      const min = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
      const times = list.match(/\d\d:\d\d/g)!.map(min);
      const dur = Number(/(\d+) мин/.exec(rest)![1]);
      const by = min(/\d\d:\d\d/.exec(rest)![0]);
      const ok = times.filter((x) => x + dur <= by);
      expect(Math.floor(ok[ok.length - 1] / 60), t.text.ru).toBe(t.answer);
    }
  });

  it("the right choice satisfies the inequality and the wrong ones do not", () => {
    for (let seed = 0; seed < 100; seed++) {
      const t = genTask("lin-ineq", 1, seed);
      const m = /−(\d+)x ([<>]) (\d+)/.exec(t.text.ru)!;
      const holds = (x: number) => (m[2] === ">" ? -Number(m[1]) * x > Number(m[3]) : -Number(m[1]) * x < Number(m[3]));
      const good = t.choices!.filter((c) => {
        const [, s, v] = /x ([<>]) ([−\d]+)/.exec(c)!;
        const b = Number(v.replace("−", "-"));
        return [-30.5, b - 0.5, b, b + 0.5, 30.5].every((x) => (s === ">" ? x > b : x < b) === holds(x));
      });
      expect(good).toEqual([t.choices![t.answer]]);
    }
  });
});

describe("answers", () => {
  it("reads commas, fractions and any minus sign", () => {
    expect(parseNumber("0,75")).toBe(0.75);
    expect(parseNumber("3/4")).toBe(0.75);
    expect(parseNumber("−3")).toBe(-3);
    expect(parseNumber("1 800")).toBe(1800);
    for (const x of ["", "abc", "1e5", "3/", "--3"]) expect(parseNumber(x)).toBeNaN();
  });
  it("an empty answer is never correct", () => {
    const zero = Array.from({ length: 500 }, (_, i) => genTask("negatives", -1, i)).find((t) => t.answer === 0)!;
    expect(isCorrect(zero, "")).toBe(false);
    expect(isCorrect(zero, "0")).toBe(true);
  });
});
