import type { Task } from "../data/graph.js";
import { taskById } from "../data/gen.js";

/** A task written by a teacher. The answer is checked like any other. */
export type CustomTask = { id: string; topicId: string; text: string; answer: number; hint: string };

export const customToTask = (c: CustomTask): Task => ({
  id: c.id,
  topicId: c.topicId,
  difficulty: 0,
  kind: "num",
  answer: c.answer,
  text: { ru: c.text, kk: c.text, en: c.text },
  hints: [
    c.hint ? { ru: c.hint, kk: c.hint, en: c.hint } : { ru: "Перечитай условие.", kk: "Шартты қайта оқы.", en: "Read the task again." },
    { ru: "Запиши, что дано и что найти.", kk: "Не берілгенін және нені табу керегін жаз.", en: "Write down what is given and what to find." },
    { ru: "Проверь вычисления.", kk: "Есептеуді тексер.", en: "Check your arithmetic." },
  ],
  explanation: { ru: `Ответ: ${c.answer}`, kk: `Жауабы: ${c.answer}`, en: `Answer: ${c.answer}` },
});

export const findTask = (id: string, custom: CustomTask[] = []): Task | undefined => {
  const own = custom.find((c) => c.id === id);
  return own ? customToTask(own) : taskById(id);
};

/** Accepts 0,75 · 0.75 · 3/4 · −3 (any minus sign) · 1 800. */
export function parseNumber(raw: string): number {
  const s = raw.replace(/[\u2212\u2013\u2014]/g, "-").replace(/,/g, ".").replace(/\s/g, "");
  const m = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s);
  if (m) return Number(m[1]) / Number(m[2]);
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

export function isCorrect(task: Task, raw: string): boolean {
  if (raw === "") return false;
  if (task.kind === "choice") return Number(raw) === task.answer;
  const v = parseNumber(raw);
  return Number.isFinite(v) && Math.abs(v - task.answer) < 1e-6;
}
