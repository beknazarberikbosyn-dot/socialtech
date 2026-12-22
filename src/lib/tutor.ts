// Client for the Socratic tutor. The API key never touches the browser:
// the request goes to the serverless function /api/tutor.
// Offline or on any error, we fall back to the pre-generated hint ladder.

import { tr, type Lang, type Task } from "../data/graph";

export type TutorReply = { text: string; source: "ai" | "offline" };

export async function askTutor(task: Task, studentAnswer: string, hintsUsed: number, lang: Lang): Promise<TutorReply> {
  const fallback = (): TutorReply => ({
    text: tr(task.hints[Math.min(hintsUsed, 2)], lang),
    source: "offline",
  });
  if (!navigator.onLine) return fallback();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20_000);
    const res = await fetch(`${import.meta.env.BASE_URL}api/tutor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify({
        lang,
        task: tr(task.text, lang),
        correctAnswer: task.kind === "choice" ? task.choices?.[task.answer] : task.answer,
        studentAnswer,
        hintsUsed,
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return fallback();
    const data = (await res.json()) as { text?: string };
    return data.text ? { text: data.text, source: "ai" } : fallback();
  } catch {
    return fallback();
  }
}
