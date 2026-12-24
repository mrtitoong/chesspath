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
 */
export function gradeCheckpoint(
  checkpoint: Checkpoint,
  answers: CheckpointAnswer[],
): CheckpointGradeResult {
  const correctByExerciseId = new Map(
    answers.map((answer) => [answer.exerciseId, answer.correct]),
  );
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
  const percent = total === 0 ? 100 : (correct / total) * 100;
  return {
    correct,
    total,
    wrongIds,
    passed: percent >= checkpoint.passPercent,
  };
}
