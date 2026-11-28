// Elo-style mastery model (1-parameter IRT). Each topic has an ability θ;
// each task has a difficulty b ∈ {-1, 0, 1}. P(correct) = σ(θ − b).
// After an answer: θ ← θ + K · (result − P). Simple enough to explain on one slide.

export const K = 0.8;

export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export function updateTheta(theta: number, difficulty: number, correct: boolean, hintsUsed = 0) {
  const p = sigmoid(theta - difficulty);
  // A correct answer after hints counts as partial credit.
  const result = correct ? Math.max(0.4, 1 - hintsUsed * 0.2) : 0;
  return theta + K * (result - p);
}

/** Mastery 0–100 shown in the UI. */
export const masteryPct = (theta: number) => Math.round(sigmoid(theta) * 100);

export type Level = "unknown" | "gap" | "shaky" | "solid";

export function levelOf(theta: number | undefined): Level {
  if (theta === undefined) return "unknown";
  const m = masteryPct(theta);
  if (m < 45) return "gap";
  if (m < 70) return "shaky";
  return "solid";
}

/** Pick the task difficulty closest to the student's ability (target P ≈ 0.7). */
export function targetDifficulty(theta: number): -1 | 0 | 1 {
  const ideal = theta - 0.85; // σ(0.85) ≈ 0.7
  if (ideal < -0.5) return -1;
  if (ideal > 0.5) return 1;
  return 0;
}
