import { TASKS, type Task } from "../data/graph";
import type { CustomTask } from "./store";

/** Built-in tasks plus the ones a teacher added on this device. */
export function allTasks(custom: CustomTask[]): Task[] {
  const extra: Task[] = custom.map((c) => ({
    id: c.id,
    topicId: c.topicId,
    difficulty: 0,
    kind: "num",
    answer: c.answer,
    text: { ru: c.text },
    hints: [{ ru: c.hint || "Перечитай условие." }, { ru: c.hint || "Запиши, что дано и что найти." }, { ru: "Проверь вычисления." }],
    explanation: { ru: `Ответ: ${c.answer}` },
  }));
  return [...TASKS, ...extra];
}

export function isCorrect(task: Task, raw: string): boolean {
  if (task.kind === "choice") return Number(raw) === task.answer;
  const v = Number(raw.replace(",", ".").replace(/\s/g, ""));
  return Number.isFinite(v) && Math.abs(v - task.answer) < 1e-6;
}
