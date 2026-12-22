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

/** 0–100: the model's estimate, used to pick difficulty. The state of a topic
 *  (mastered / not / unclear / unchecked) comes from lib/evidence.ts, not from here. */
export const masteryPct = (theta: number) => Math.round(sigmoid(theta) * 100);

/** Difficulty inside a lesson: one step up after a clean right answer, one down after a mistake. */
export function nextLessonDifficulty(prev: -1 | 0 | 1, correct: boolean, hintsUsed: number): -1 | 0 | 1 {
  if (!correct) return Math.max(-1, prev - 1) as -1 | 0;
  return hintsUsed ? prev : (Math.min(1, prev + 1) as 0 | 1);
}
