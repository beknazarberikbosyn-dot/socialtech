// Class storage: keys, tokens and checks shared by /api/class and /api/sync.
import { createHash, randomBytes, randomInt } from "node:crypto";
import type { Assignment, ClassAnswer } from "../src/lib/classroom.js";
import type { CustomTask } from "../src/lib/tasks.js";
import { kv, pairs } from "./_kv.js";

/** Data of a class nobody touched for this long disappears by itself. */
export const TTL = 400 * 86_400;
export const MIN_ANON = 5;

export type ClassRec = { code: string; name: string; keyHash: string; createdAt: string };
export type StudentRec = { id: string; name: string; tokenHash: string; joinedAt: string };

export const K = {
  cls: (c: string) => `kopir:class:${c}`,
  students: (c: string) => `kopir:class:${c}:students`,
  tasks: (c: string) => `kopir:class:${c}:assignments`,
  answers: (c: string, s: string) => `kopir:class:${c}:answers:${s}`,
  wb: (c: string, day: string) => `kopir:class:${c}:wb:${day}`,
  token: (hash: string) => `kopir:token:${hash}`,
};

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const secret = () => randomBytes(24).toString("base64url");
export const newId = () => randomBytes(8).toString("hex");
// no 0/O, 1/I/L: the code is read aloud in class
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join("");
export const cleanCode = (x: unknown) => (typeof x === "string" ? x.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) : "");
export const cleanText = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");

export const fail = (status: number, error: string) => Response.json({ error }, { status });
export const bearer = (r: Request) => /^Bearer ([\w-]{10,80})$/.exec(r.headers.get("authorization") ?? "")?.[1] ?? "";
export const parse = <T>(x: unknown): T | null => {
  try {
    return typeof x === "string" ? (JSON.parse(x) as T) : ((x as T) ?? null);
  } catch {
    return null;
  }
};

export async function getClass(code: string): Promise<ClassRec | null> {
  if (code.length !== 6) return null;
  const [raw] = await kv(["GET", K.cls(code)]);
  return parse<ClassRec>(raw);
}

/** The class this teacher key opens, or null. */
export async function teacherClass(request: Request, code: string): Promise<ClassRec | null> {
  const cls = await getClass(code);
  const key = bearer(request);
  return cls && key && sha(key) === cls.keyHash ? cls : null;
}

export async function studentOf(request: Request): Promise<{ cls: ClassRec; student: StudentRec } | null> {
  const token = bearer(request);
  if (!token) return null;
  const [raw] = await kv(["GET", K.token(sha(token))]);
  const ref = parse<{ code: string; id: string }>(raw);
  if (!ref) return null;
  const [c, s] = await kv(["GET", K.cls(ref.code)], ["HGET", K.students(ref.code), ref.id]);
  const cls = parse<ClassRec>(c);
  const student = parse<StudentRec>(s);
  return cls && student ? { cls, student } : null;
}

const values = <T>(flat: unknown) => pairs(flat).map(([, v]) => parse<T>(v)).filter((x): x is T => !!x);
export const readStudents = async (code: string) => values<StudentRec>((await kv(["HGETALL", K.students(code)]))[0]);
export const readAssignments = async (code: string) =>
  values<Assignment>((await kv(["HGETALL", K.tasks(code)]))[0]).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export async function readAnswers(code: string, ids: string[]): Promise<ClassAnswer[][]> {
  if (!ids.length) return [];
  return (await kv(...ids.map((id) => ["HGETALL", K.answers(code, id)]))).map((x) => values<ClassAnswer>(x));
}
export const customTasks = (list: Assignment[]): CustomTask[] => list.flatMap((a) => (a.custom ? [{ ...a.custom, topicId: a.topicId }] : []));

export async function removeStudent(code: string, s: StudentRec) {
  await kv(["DEL", K.token(s.tokenHash)], ["DEL", K.answers(code, s.id)], ["HDEL", K.students(code), s.id]);
}
