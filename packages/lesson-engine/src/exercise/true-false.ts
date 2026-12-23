import type { Exercise } from "../content/types";
import { evaluateWrongAttempt, type WrongAttemptResult } from "./wrong-attempt";

// A "true_false" exercise: the learner picks one of the two localized
// `options` (true/false) and we compare it to `correct.answer`
// (docs/tdd.md §13.1 row "type: true_false"; data e.g.
// data/content/level-0/exercises/l0-board-01-ex6.json).
export interface TrueFalseExercise extends Exercise {
  correct: { answer: boolean };
  hintAfterWrongAttempts?: number;
}

export function isTrueFalseExercise(
  exercise: Exercise,
): exercise is TrueFalseExercise {
  const correct = (exercise as { correct?: { answer?: unknown } }).correct;
  return exercise.type === "true_false" && typeof correct?.answer === "boolean";
}

export type TrueFalseAnswerResult =
  { status: "correct"; answer: boolean } | WrongAttemptResult;

export function evaluateTrueFalseAnswer(
  exercise: TrueFalseExercise,
  answer: boolean,
  wrongAttemptsBefore: number,
): TrueFalseAnswerResult {
  if (exercise.correct.answer === answer) {
    return { status: "correct", answer };
  }
  return evaluateWrongAttempt(
    wrongAttemptsBefore,
    exercise.hintAfterWrongAttempts,
  );
}
