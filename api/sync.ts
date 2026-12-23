// Vercel Function: receives the answers a student's device has queued.
// It replies with the ids that are REALLY in the database; the device marks only those as
// sent and keeps the rest in the queue. Sending the same answer twice is harmless.
import { TOPICS } from "../src/data/graph.js";
import { checksOf, passed, type ClassAnswer, type Phase } from "../src/lib/classroom.js";
import { findTask, isCorrect } from "../src/lib/tasks.js";
import { allow, kv, kvReady } from "./_kv.js";
import { bearer, customTasks, fail, K, readAnswers, readAssignments, readStudents, sha, studentOf, TTL } from "./_class.js";

const MAX_BATCH = 200;
const MAX_ANSWERS = 10_000;
const PHASES: Phase[] = ["diag", "practice", "control", "delayed"];

export async function POST(request: Request): Promise<Response> {
  if (!kvReady()) return fail(503, "not_configured");
  let body: { answers?: unknown; wellbeing?: { date?: unknown; value?: unknown } };
  try {
    body = await request.json();
  } catch {
    return fail(400, "bad_json");
  }
  const list = Array.isArray(body?.answers) ? (body.answers as Record<string, unknown>[]) : [];
  if (list.length > MAX_BATCH) return fail(413, "batch_too_large");
  try {
    const me = await studentOf(request);
    if (!me) return fail(401, "not_a_member");
    const { cls, student } = me;
    if (!(await allow(request, `sync:${student.id}`, 600))) return fail(429, "too_many");

    const assignments = await readAssignments(cls.code);
    const custom = customTasks(assignments);
    const good: ClassAnswer[] = [];
    const rejected: { id: string; reason: string }[] = [];
    for (const x of list) {
      const id = typeof x?.id === "string" && /^[\w-]{4,60}$/.test(x.id) ? x.id : "";
      if (!id) continue; // without an id there is nothing to confirm
      const task = typeof x.taskId === "string" ? findTask(x.taskId, custom) : undefined;
      const at = typeof x.at === "string" ? Date.parse(x.at) : NaN;
      if (!task || !TOPICS.some((t) => t.id === task.topicId)) rejected.push({ id, reason: "unknown_task" });
      else if (!Number.isFinite(at)) rejected.push({ id, reason: "bad_date" });
      else
        good.push({
          id,
          taskId: task.id,
          topicId: task.topicId,
          d: task.difficulty,
          // the server checks the answer itself; answers from old versions have no text
          correct: typeof x.raw === "string" ? isCorrect(task, x.raw) : x.correct === true,
          hintsUsed: Math.min(3, Math.max(0, Math.round(Number(x.hintsUsed) || 0))),
          at: new Date(Math.min(at, Date.now())).toISOString(),
          phase: PHASES.includes(x.phase as Phase) ? (x.phase as Phase) : "practice",
          ...(typeof x.checkId === "string" && /^[\w-]{1,40}$/.test(x.checkId) ? { checkId: x.checkId } : {}),
        });
    }

    const key = K.answers(cls.code, student.id);
    let saved: string[] = [];
    if (good.length) {
      const unique = new Map(good.map(a => [a.id, a] as const));
      saved = [...unique.keys()];
      const [have, ...existing] = await kv(["HLEN", key], ...saved.map(id => ["HGET", key, id]));
      const fresh = saved.filter((_, index) => existing[index] == null);
      if (Number(have) + fresh.length > MAX_ANSWERS) return fail(409, "too_many_answers");
      if (fresh.length) await kv(
        ["HSET", key, ...fresh.flatMap(id => [id, JSON.stringify(unique.get(id))])],
        ["EXPIRE", key, TTL]
      );
    }

    const wb = body.wellbeing;
    if (wb && typeof wb.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(wb.date) && [1, 2, 3, 4, 5].includes(wb.value as number)) {
      // no name and no student id next to the value
      const k = K.wb(cls.code, wb.date);
      await kv(["HSET", k, sha(`${bearer(request)}|${wb.date}`).slice(0, 16), String(wb.value)], ["EXPIRE", k, 30 * 86_400]);
    }

    const ids = (await readStudents(cls.code)).map((s) => s.id);
    // Refresh the sender and any missing summaries. Never count departed students.
    const summaryKey = (id: string) => K.answers(cls.code, id) + ":closed";
    const counts = ids.length ? await kv(...ids.map(id => ["GET", summaryKey(id)])) : [];
    const missing = ids.filter((id, i) => counts[i] == null || (id === student.id && saved.length > 0));
    const rows = await readAnswers(cls.code, missing);
    const updated = new Map(missing.map((id, i) => [id, Object.values(checksOf(rows[i])).filter(c => passed(c.control)).length] as const));
    if (updated.size) await kv(...Array.from(updated, ([id, n]) => ["SET", summaryKey(id), n, "EX", 300]));
    const classClosed = ids.reduce((sum, id, i) => sum + (updated.get(id) ?? Number(counts[i])), 0);
    return Response.json(
      {
        saved,
        rejected,
        className: cls.name,
        assignments: assignments.filter((a) => !a.students || a.students.includes(student.id)).map((a) => ({ ...a, students: null })),
        classClosed,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return fail(502, "storage_failed");
  }
}
