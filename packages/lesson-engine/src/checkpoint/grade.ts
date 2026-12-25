import type { Checkpoint } from "../content/types";

export interface CheckpointAnswer {
  exerciseId: string;
  correct: boolean;
}

export interface CheckpointGradeResult {
  correct: number;
  total: number;
  wrongIds: string[];
  passed: boolean;
}

/**
 * Grades one data-driven checkpoint test (GWT-FP-03/04, R-004): an exercise
 * with no matching answer counts as wrong, same as an answered-incorrectly
 * one, rather than being left out of the count. The pass threshold is always
 * read from checkpoint.passPercent (data/schemas/level.schema.json) -- never
 * hard-coded here.
 *
 * When `answers` has more than one entry for the same exerciseId, the FIRST
 * one in the array wins (GDD core-loop.md §4.2, Lan 25/12) -- a wrong attempt
 * followed by a correct retry on the same exerciseId still counts as wrong.
 *
 * Compares with integer arithmetic (`correct * 100 >= passPercent * total`),
 * never a `(correct / total) * 100` float percentage, so the pass/fail line
 * can't shift by floating-point rounding (PR #42 review, Khoa note 1).
 */
export function gradeCheckpoint(
  checkpoint: Checkpoint,
  answers: CheckpointAnswer[],
): CheckpointGradeResult {
  const correctByExerciseId = new Map<string, boolean>();
  for (const answer of answers) {
    if (!correctByExerciseId.has(answer.exerciseId)) {
      correctByExerciseId.set(answer.exerciseId, answer.correct);
    }
  }
  const wrongIds: string[] = [];
  let correct = 0;
  for (const exerciseId of checkpoint.exerciseIds) {
    if (correctByExerciseId.get(exerciseId) === true) {
      correct += 1;
    } else {
      wrongIds.push(exerciseId);
    }
  }
  const total = checkpoint.exerciseIds.length;
  return {
    correct,
    total,
    wrongIds,
    passed: total === 0 || correct * 100 >= checkpoint.passPercent * total,
  };
}
