import { beforeEach, describe, expect, it, vi } from "vitest";
import * as cls from "../api/class";
import * as sync from "../api/sync";
import { genTask } from "../src/data/gen";
import { groupsOf, weekly, type ClassAnswer, type ClassPanel } from "../src/lib/classroom";
import { demoPanel } from "../src/data/mockClass";

process.env.KV_MEMORY = "1";
let ip = 0;
beforeEach(() => void ip++);
const req = (url: string, body?: unknown, token?: string) =>
  new Request(`http://x${url}`, {
    method: body === undefined ? "GET" : "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { "x-forwarded-for": `10.0.0.${ip}`, ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
const json = async (r: Response | Promise<Response>) => ({ status: (await r).status, ...((await (await r).json()) as any) });
const create = (name = "9А") => json(cls.POST(req("/api/class", { action: "create", name })));
const join = (code: string, name: string) => json(cls.POST(req("/api/class", { action: "join", code, name })));
const send = (token: string, answers: unknown[], extra = {}) => json(sync.POST(req("/api/sync", { answers, ...extra }, token)));
const panel = (code: string, key: string) => json(cls.GET(req(`/api/class?code=${code}`, undefined, key))) as Promise<ClassPanel & { status: number }>;
let k = 0;
const answer = (topicId: string, right: boolean, d: -1 | 0 | 1 = 0, over = {}) => {
  const t = genTask(topicId, d, ++k);
  return { id: `ans-${k}`, taskId: t.id, topicId, correct: right, raw: right ? String(t.answer) : "999999", hintsUsed: 0, at: new Date(Date.now() - 1000 + k).toISOString(), phase: "practice", ...over };
};

describe("student answers → server → teacher", () => {
  it("the teacher sees what the student solved on another device", async () => {
    const c = await create();
    const s = await join(c.code.toLowerCase(), "Аружан");
    const sent = [answer("fractions", false), answer("fractions", false), answer("percent", true), answer("percent", true, 1)];
    const r = await send(s.token, sent);
    expect(r.saved.sort()).toEqual(sent.map((a) => a.id).sort());
    const p = await panel(c.code, c.key);
    expect(p.students).toHaveLength(1);
    expect(p.students[0]).toMatchObject({ name: "Аружан", answered: 4, levels: { fractions: "gap", percent: "solid", sqrt: "unknown" } });
    expect(JSON.stringify(p)).not.toMatch(/tokenHash|keyHash/);
  });

  it("confirms only what was saved and names what was refused", async () => {
    const c = await create();
    const s = await join(c.code, "Б");
    const good = answer("sqrt", true);
    const r = await send(s.token, [good, { ...answer("sqrt", true), taskId: "g.nope.1.1" }, { ...answer("sqrt", true), at: "yesterday" }, { taskId: "sq1" }]);
    expect(r.saved).toEqual([good.id]);
    expect(r.rejected.map((x: any) => x.reason)).toEqual(["unknown_task", "bad_date"]);
  });

  it("the same answer sent twice is stored once", async () => {
    const c = await create();
    const s = await join(c.code, "В");
    const a = answer("sqrt", true);
    await send(s.token, [a]);
    expect((await send(s.token, [a])).saved).toEqual([a.id]);
    expect((await panel(c.code, c.key)).students[0].answered).toBe(1);
  });

  it("checks the answer itself instead of trusting the device", async () => {
    const c = await create();
    const s = await join(c.code, "Г");
    await send(s.token, [{ ...answer("sqrt", false), correct: true }, { ...answer("sqrt", false), correct: true }]);
    expect((await panel(c.code, c.key)).students[0].levels.sqrt).toBe("gap");
  });

  it("without a database nothing is confirmed", async () => {
    delete process.env.KV_MEMORY;
    vi.resetModules();
    const fresh = await import("../api/sync");
    process.env.KV_MEMORY = "1";
    const r = await json(fresh.POST(req("/api/sync", { answers: [answer("sqrt", true)] }, "x".repeat(32))));
    expect(r).toEqual({ status: 503, error: "not_configured" });
  });
});

describe("access", () => {
  it("a class opens only with its own key", async () => {
    const a = await create();
    const b = await create();
    expect((await panel(a.code, b.key)).status).toBe(403);
    expect((await panel(a.code, "")).status).toBe(403);
    const s = await join(a.code, "Д");
    expect((await panel(a.code, s.token)).status).toBe(403);
    expect((await json(cls.POST(req("/api/class", { action: "delete", code: a.code }, b.key)))).status).toBe(403);
  });
  it("answers need a student token; a wrong code does not let in", async () => {
    expect((await send("y".repeat(32), [answer("sqrt", true)])).status).toBe(401);
    expect((await join("ZZZZZZ", "Е")).status).toBe(404);
    expect((await join("", "Е")).status).toBe(404);
  });
  it("limits batch size, joins of one class and creation", async () => {
    const c = await create();
    const s = await join(c.code, "Ж");
    expect((await send(s.token, Array.from({ length: 201 }, () => answer("sqrt", true)))).status).toBe(413);
    let last = 0;
    for (let i = 0; i < 60; i++) last = (await join(c.code, `У${i}`)).status;
    expect(last).toBe(409);
    ip = 200;
    const codes = [];
    for (let i = 0; i < 21; i++) codes.push((await create()).status);
    expect(codes.filter((x) => x === 429)).toHaveLength(1);
  });
  it("leaving and removing delete the data and the access", async () => {
    const c = await create();
    const [x, y] = [await join(c.code, "З"), await join(c.code, "И")];
    await send(x.token, [answer("sqrt", true)]);
    await json(cls.POST(req("/api/class", { action: "leave" }, x.token)));
    expect((await send(x.token, [])).status).toBe(401);
    await json(cls.POST(req("/api/class", { action: "remove", code: c.code, id: y.studentId }, c.key)));
    expect((await send(y.token, [])).status).toBe(401);
    expect((await panel(c.code, c.key)).students).toEqual([]);
    await json(cls.POST(req("/api/class", { action: "delete", code: c.code }, c.key)));
    expect((await panel(c.code, c.key)).status).toBe(403);
  });
});

describe("assignments", () => {
  it("reach the right students and count finished tasks", async () => {
    const c = await create();
    const [x, y] = [await join(c.code, "К"), await join(c.code, "Л")];
    const assign = (b: object) => json(cls.POST(req("/api/class", { action: "assign", code: c.code, ...b }, c.key)));
    expect((await assign({ topicId: "sqrt", count: 2, students: [x.studentId] })).status).toBe(200);
    expect((await assign({ topicId: "sqrt", students: ["stranger"] })).status).toBe(400);
    expect((await assign({ topicId: "nope" })).status).toBe(400);
    expect((await send(x.token, [])).assignments).toHaveLength(1);
    expect((await send(y.token, [])).assignments).toHaveLength(0);
    const later = () => ({ at: new Date(Date.now() + 5).toISOString() });
    await new Promise((r) => setTimeout(r, 5));
    await send(x.token, [answer("sqrt", true, 0, later()), answer("sqrt", false, 0, later())]);
    expect((await panel(c.code, c.key)).assignments[0].done).toEqual({ [x.studentId]: 2 });
  });
  it("a teacher's own task is checked by the server", async () => {
    const c = await create();
    const s = await join(c.code, "М");
    await json(cls.POST(req("/api/class", { action: "assign", code: c.code, topicId: "sqrt", custom: { text: "√4 <b>?", answer: 2, hint: "" } }, c.key)));
    const [a] = (await send(s.token, [])).assignments;
    expect(a.custom.text).toBe("√4 b ?");
    const r = await send(s.token, [{ id: "own-1", taskId: a.custom.id, raw: "2", correct: false, at: new Date(Date.now() + 5).toISOString() }]);
    expect(r.saved).toEqual(["own-1"]);
    expect((await panel(c.code, c.key)).assignments[0].done).toEqual({ [s.studentId]: 1 });
  });
});

it("class wellbeing is shown only from five answers and never with names", async () => {
  const c = await create();
  const date = new Date().toISOString().slice(0, 10);
  const tokens = [];
  for (let i = 0; i < 5; i++) tokens.push((await join(c.code, `Н${i}`)).token);
  for (const t of tokens.slice(0, 4)) await send(t, [], { wellbeing: { date, value: 2 } });
  expect((await panel(c.code, c.key)).wellbeing).toEqual([]);
  await send(tokens[4], [], { wellbeing: { date, value: 4 } });
  expect((await panel(c.code, c.key)).wellbeing).toEqual([{ day: date.slice(5), avg: 2.4 }]);
});

describe("groups and the weekly report", () => {
  it("every student is in exactly one group", () => {
    const p = demoPanel(null);
    const all = groupsOf(p.students).flatMap((g) => g.students);
    expect(all).toHaveLength(p.students.length);
    expect(new Set(all).size).toBe(p.students.length);
  });
  it("groups by a shared confirmed cause", () => {
    const g = groupsOf([
      { id: "a", levels: { fractions: "gap", percent: "gap" } },
      { id: "b", levels: { fractions: "gap" } },
      { id: "c", levels: { percent: "gap" } },
      { id: "d", levels: { fractions: "unknown" } },
      { id: "e", levels: { fractions: "solid" } },
    ]);
    expect(g).toEqual([
      { kind: "root", topicId: "fractions", students: ["a", "b"] },
      { kind: "possible", topicId: "percent", students: ["c"] },
      { kind: "ready", topicId: null, students: ["e"] },
      { kind: "unchecked", topicId: null, students: ["d"] },
    ]);
  });
  it("reports only changes of the last seven days", () => {
    const now = Date.now();
    let i = 0;
    const a = (ok: boolean, daysAgo: number): ClassAnswer => ({ id: `${i}`, taskId: `g.sqrt.1.${i++}`, topicId: "sqrt", d: 0, correct: ok, hintsUsed: 0, at: new Date(now - daysAgo * 86_400_000).toISOString(), phase: "practice" });
    expect(weekly([{ answers: [a(false, 20), a(false, 20), a(true, 2), a(true, 1)] }], now)).toMatchObject({ active: 1, answers: 2, topics: [{ topicId: "sqrt", up: 1, down: 0 }] });
    expect(weekly([{ answers: [a(true, 20), a(true, 20), a(false, 2), a(false, 1)] }], now).topics).toEqual([{ topicId: "sqrt", up: 0, down: 1 }]);
    expect(weekly([{ answers: [a(true, 20), a(true, 20)] }], now)).toEqual({ active: 0, answers: 0, controls: 0, topics: [] });
  });
});
