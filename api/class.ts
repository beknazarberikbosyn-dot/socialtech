// Vercel Function: classes.
//   POST {action:"create", name}                 → {code, key}         (teacher)
//   POST {action:"join", code, name}             → {token, className}  (student)
//   POST {action:"assign"|"unassign"|"remove"|"delete", code, …} + teacher key
//   POST {action:"leave"} + student token        → deletes the student's data
//   GET  ?code=…  + teacher key                  → the panel
import { TOPICS } from "../src/data/graph.js";
import { checksOf, passed, progressOf, studentView, weekly, type Assignment, type ClassPanel } from "../src/lib/classroom.js";
import { allow, kv, kvReady, pairs } from "./_kv.js";
import {
  cleanCode,
  cleanText,
  fail,
  getClass,
  K,
  MIN_ANON,
  newCode,
  newId,
  readAnswers,
  readAssignments,
  readStudents,
  removeStudent,
  secret,
  sha,
  studentOf,
  teacherClass,
  TTL,
  type ClassRec,
  type StudentRec,
} from "./_class.js";

const MAX_STUDENTS = 60;
const MAX_ASSIGNMENTS = 100;
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request): Promise<Response> {
  if (!kvReady()) return fail(503, "not_configured");
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail(400, "bad_json");
  }
  if (!b || typeof b !== "object") return fail(400, "bad_json");
  try {
    switch (b.action) {
      case "create":
        return await create(request, b);
      case "join":
        return await join(request, b);
      case "leave": {
        const me = await studentOf(request);
        if (!me) return fail(401, "not_a_member");
        await removeStudent(me.cls.code, me.student);
        return Response.json({ ok: true });
      }
    }
    const cls = await teacherClass(request, cleanCode(b.code));
    if (!cls) return fail(403, "wrong_key");
    switch (b.action) {
      case "assign":
        return await assign(cls, b);
      case "unassign":
        await kv(["HDEL", K.tasks(cls.code), String(b.id ?? "")]);
        return Response.json({ ok: true });
      case "remove": {
        const s = (await readStudents(cls.code)).find((x) => x.id === b.id);
        if (s) await removeStudent(cls.code, s);
        return Response.json({ ok: true });
      }
      case "delete": {
        for (const s of await readStudents(cls.code)) await removeStudent(cls.code, s);
        await kv(["DEL", K.students(cls.code)], ["DEL", K.tasks(cls.code)], ...lastDays().map((d) => ["DEL", K.wb(cls.code, d)]), ["DEL", K.cls(cls.code)]);
        return Response.json({ ok: true });
      }
      default:
        return fail(400, "unknown_action");
    }
  } catch {
    return fail(502, "storage_failed");
  }
}

async function create(request: Request, b: Record<string, unknown>) {
  if (!(await allow(request, "class-create", 20))) return fail(429, "too_many");
  const name = cleanText(b.name, 60);
  if (!name) return fail(400, "name_required");
  const key = secret();
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const rec: ClassRec = { code, name, keyHash: sha(key), createdAt: new Date().toISOString() };
    const [ok] = await kv(["SET", K.cls(code), JSON.stringify(rec), "NX", "EX", TTL]);
    if (ok) return Response.json({ code, key, name });
  }
  return fail(502, "storage_failed");
}

async function join(request: Request, b: Record<string, unknown>) {
  // a whole class can sit behind one school address
  if (!(await allow(request, "class-join", 200))) return fail(429, "too_many");
  const name = cleanText(b.name, 40);
  if (!name) return fail(400, "name_required");
  const cls = await getClass(cleanCode(b.code));
  if (!cls) return fail(404, "no_such_class");
  const [count] = await kv(["HLEN", K.students(cls.code)]);
  if (Number(count) >= MAX_STUDENTS) return fail(409, "class_full");
  const token = secret();
  const s: StudentRec = { id: newId(), name, tokenHash: sha(token), joinedAt: new Date().toISOString() };
  await kv(
    ["HSET", K.students(cls.code), s.id, JSON.stringify(s)],
    ["SET", K.token(s.tokenHash), JSON.stringify({ code: cls.code, id: s.id }), "EX", TTL],
    ["EXPIRE", K.students(cls.code), TTL],
    ["EXPIRE", K.cls(cls.code), TTL]
  );
  return Response.json({ token, studentId: s.id, code: cls.code, className: cls.name });
}

async function assign(cls: ClassRec, b: Record<string, unknown>) {
  const topicId = String(b.topicId ?? "");
  if (!TOPICS.some((t) => t.id === topicId)) return fail(400, "unknown_topic");
  const [n] = await kv(["HLEN", K.tasks(cls.code)]);
  if (Number(n) >= MAX_ASSIGNMENTS) return fail(409, "too_many_assignments");
  const known = new Set((await readStudents(cls.code)).map((s) => s.id));
  const students = Array.isArray(b.students) ? b.students.filter((x): x is string => known.has(x as string)) : null;
  if (students && !students.length) return fail(400, "no_students");
  const c = b.custom as { text?: unknown; answer?: unknown; hint?: unknown } | undefined;
  const text = cleanText(c?.text, 600);
  if (c && (!text || typeof c.answer !== "number" || !Number.isFinite(c.answer))) return fail(400, "bad_task");
  const id = newId();
  const a: Assignment = {
    id,
    topicId,
    count: Math.min(20, Math.max(1, Math.round(Number(b.count) || 5))),
    due: typeof b.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.due) ? b.due : null,
    createdAt: new Date().toISOString(),
    students,
    ...(c ? { custom: { id: `c.${id}`, text, answer: c.answer as number, hint: cleanText(c.hint, 300) } } : {}),
  };
  await kv(["HSET", K.tasks(cls.code), id, JSON.stringify(a)], ["EXPIRE", K.tasks(cls.code), TTL]);
  return Response.json({ ok: true, assignment: a });
}

const lastDays = () => Array.from({ length: 15 }, (_, i) => new Date(Date.now() - (13 - i) * 86_400_000).toISOString().slice(0, 10));

export async function GET(request: Request): Promise<Response> {
  if (!kvReady()) return fail(503, "not_configured");
  try {
    const cls = await teacherClass(request, cleanCode(new URL(request.url).searchParams.get("code")));
    if (!cls) return fail(403, "wrong_key");
    const students = (await readStudents(cls.code)).sort((a, b) => a.name.localeCompare(b.name));
    const answers = await readAnswers(cls.code, students.map((s) => s.id));
    const assignments = await readAssignments(cls.code);
    const days = lastDays();
    const wb = await kv(...days.map((d) => ["HGETALL", K.wb(cls.code, d)]));
    const panel: ClassPanel = {
      code: cls.code,
      name: cls.name,
      students: students.map((s, i) => ({ ...studentView(s.id, s.name, answers[i]), joinedAt: s.joinedAt })),
      assignments: assignments.map((a) => ({
        ...a,
        done: Object.fromEntries(students.flatMap((s, i) => (!a.students || a.students.includes(s.id) ? [[s.id, progressOf(a, answers[i]).done]] : []))),
      })),
      weekly: weekly(answers.map((a) => ({ answers: a }))),
      wellbeing: days.flatMap((day, i) => {
        const v = pairs(wb[i]).map(([, x]) => Number(x));
        return v.length >= MIN_ANON ? [{ day: day.slice(5), avg: Math.round((v.reduce((a, x) => a + x, 0) / v.length) * 10) / 10 }] : [];
      }),
      closed: answers.reduce((n, a) => n + Object.values(checksOf(a)).filter((c) => passed(c.control)).length, 0),
    };
    return Response.json(panel, { headers: NO_STORE });
  } catch {
    return fail(502, "storage_failed");
  }
}
