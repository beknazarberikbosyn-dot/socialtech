// Synthetic class 9A (20 students) for the teacher panel demo.
// Deterministic (seeded) so the live demo always shows the same picture.

import { TOPICS, topicById } from "./graph";

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  "Айгерим", "Нурсултан", "Дания", "Ерасыл", "Аружан", "Бекзат", "Мадина", "Алихан", "Жансая", "Темирлан",
  "Камила", "Санжар", "Асель", "Даулет", "Томирис", "Ильяс", "Акбота", "Мирас", "Сабина", "Арман",
];

export type MockStudent = { id: string; name: string; theta: Record<string, number> };

const rand = mulberry32(2026);

export const MOCK_CLASS: MockStudent[] = NAMES.map((name, i) => {
  const base = rand() * 1.8 + 0.3; // overall ability
  const theta: Record<string, number> = {};
  // Story for the demo: 12 of 20 have a fractions gap that propagates upward.
  const fractionsGap = i % 5 !== 0 && i % 7 !== 3 && i < 18;
  for (const t of TOPICS) {
    let v = base + (rand() - 0.5) * 1.4 - (t.grade - 6) * 0.2;
    if (fractionsGap && t.id === "fractions") v = -1.2 - rand() * 0.5;
    if (fractionsGap && topicById(t.id).prereqs.includes("fractions")) v -= 0.9;
    if (t.id === "r-interpret" && rand() < 0.4) v -= 1.2;
    theta[t.id] = Math.max(-2.5, Math.min(2.5, v));
  }
  return { id: `s${i + 1}`, name, theta };
});

/** Root gap = a gap topic whose own prerequisites are not gaps. */
export function rootGapsOf(theta: Record<string, number>, isGap: (v: number | undefined) => boolean) {
  return TOPICS.filter((t) => isGap(theta[t.id]) && t.prereqs.every((p) => !isGap(theta[p]))).map((t) => t.id);
}

/** Anonymous class wellbeing (1–5), last 14 days. Stress rises before the mock exam. */
export const CLASS_WELLBEING: { day: string; avg: number }[] = Array.from({ length: 14 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (13 - i));
  const dip = i > 8 ? (i - 8) * 0.18 : 0;
  return { day: d.toISOString().slice(5, 10), avg: +(3.9 - dip + (rand() - 0.5) * 0.3).toFixed(2) };
});
