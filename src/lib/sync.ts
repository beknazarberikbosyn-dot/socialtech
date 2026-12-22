// Queue → server → confirmed ids → status. An answer is marked as sent only when the
// server names its id. Everything works without a class and without a network.

import type { Assignment, ClassPanel } from "./classroom";
import { getState, setState, todayISO, type Membership, type TeacherAccess } from "./store";

const url = (path: string) => `${import.meta.env.BASE_URL}api/${path}`;
const BATCH = 100;

export class ApiError extends Error {}

/** Throws ApiError with a short code: offline, no_server, not_configured, wrong_key, … */
async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  if (!navigator.onLine) throw new ApiError("offline");
  let res: Response;
  try {
    res = await fetch(url(path), {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}) },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError("offline");
  }
  // GitHub Pages answers unknown paths with an HTML page: there is no server there
  if (!(res.headers.get("content-type") ?? "").includes("json")) throw new ApiError("no_server");
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new ApiError(data?.error ?? "no_server");
  return data;
}
const post = <T>(path: string, body: unknown, token?: string) => call<T>(path, { method: "POST", body: JSON.stringify(body), token });

type SyncReply = { saved: string[]; rejected: { id: string; reason: string }[]; className: string; assignments: Assignment[]; classClosed: number };

let running: Promise<string | null> | null = null;

/** Sends the queue. Returns null when everything is confirmed, or the reason it stopped. */
export function flushOutbox(): Promise<string | null> {
  running ??= send().finally(() => (running = null));
  return running;
}

async function send(): Promise<string | null> {
  try {
    for (let round = 0; round < 200; round++) {
      const s = getState();
      const m = s.membership;
      if (!m) return null;
      const batch = s.answers.filter((a) => !a.synced && !a.rejected).slice(0, BATCH);
      const today = s.wellbeing.find((w) => w.date === todayISO());
      const wb = m.shareWellbeing && today && m.wellbeingSent !== `${today.date}:${today.value}` ? today : undefined;
      if (round > 0 && !batch.length) return null;
      const r = await post<SyncReply>("sync", { answers: batch, wellbeing: wb }, m.token);
      const saved = new Set(r.saved);
      const bad = new Map(r.rejected.map((x) => [x.id, x.reason]));
      setState((st) => {
        // left or changed the class while the request was on its way
        if (st.membership?.token !== m.token) return {};
        return {
          answers: st.answers.map((a) => (saved.has(a.id) ? { ...a, synced: true } : bad.has(a.id) ? { ...a, rejected: bad.get(a.id) } : a)),
          assignments: r.assignments,
          classClosed: r.classClosed,
          customTasks: [...st.customTasks.filter((c) => !c.id.startsWith("c.")), ...r.assignments.flatMap((a) => (a.custom ? [{ ...a.custom, topicId: a.topicId }] : []))],
          membership: { ...st.membership, className: r.className, ...(wb ? { wellbeingSent: `${wb.date}:${wb.value}` } : {}) },
        };
      });
      // nothing was confirmed: stop instead of looping, the queue stays for later
      if (batch.length && !saved.size && !bad.size) return "not_saved";
    }
    return null;
  } catch (e) {
    const code = e instanceof ApiError ? e.message : "offline";
    if (code === "not_a_member") setState({ membership: null, assignments: [], classClosed: null });
    return code;
  }
}

// ── student ──
export async function joinClass(code: string, name: string): Promise<string | null> {
  const r = await post<Omit<Membership, "shareWellbeing">>("class", { action: "join", code, name });
  setState((s) => ({
    membership: { code: r.code, className: r.className, studentId: r.studentId, token: r.token, shareWellbeing: false },
    // a new class starts with an empty record, so all answers are sent again
    answers: s.answers.map((a) => ({ ...a, synced: false, rejected: undefined })),
  }));
  return flushOutbox();
}

/** Deletes the student's data on the server, then forgets the class on this device. */
export async function leaveClass(): Promise<void> {
  const m = getState().membership;
  if (!m) return;
  try {
    await post("class", { action: "leave" }, m.token);
  } catch (e) {
    if (!(e instanceof ApiError) || e.message !== "not_a_member") throw e;
  }
  setState({ membership: null, assignments: [], classClosed: null });
}

// ── teacher ──
export async function createClass(name: string): Promise<void> {
  setState({ teacher: await post<TeacherAccess>("class", { action: "create", name }) });
}
export async function openClass(code: string, key: string): Promise<void> {
  const p = await loadPanel({ code, key });
  setState({ teacher: { code: p.code, name: p.name, key } });
}
export const loadPanel = (t: { code: string; key: string }) => call<ClassPanel>(`class?code=${encodeURIComponent(t.code)}`, { token: t.key });
export const teacherAction = (t: TeacherAccess, body: Record<string, unknown>) => post<{ ok: true }>("class", { ...body, code: t.code }, t.key);
