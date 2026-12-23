import type { Exercise } from "../content/types";
import { evaluateWrongAttempt, type WrongAttemptResult } from "./wrong-attempt";

// A "click_square" exercise (chạm ô / chạm hàng): correct.squares lists every
// square that counts as correct — tapping any one of them is enough
// (docs/tdd.md §13.1 row "type: click_square": "bất kỳ ô nào trong danh sách
// là đúng"; a "row" exercise like l0-setup-02-ex6 lists all 8 squares of that
// row for exactly this reason).
export interface ClickSquareExercise extends Exercise {
  correct: { squares: string[] };
  hintAfterWrongAttempts?: number;
}

export function isClickSquareExercise(
  exercise: Exercise,
): exercise is ClickSquareExercise {
  const correct = (exercise as { correct?: { squares?: unknown } }).correct;
  return exercise.type === "click_square" && Array.isArray(correct?.squares);
}

export type SquareClickResult =
  { status: "correct"; square: string } | WrongAttemptResult;

export function evaluateSquareClick(
  exercise: ClickSquareExercise,
  square: string,
  wrongAttemptsBefore: number,
): SquareClickResult {
  if (exercise.correct.squares.includes(square)) {
    return { status: "correct", square };
  }
  return evaluateWrongAttempt(
    wrongAttemptsBefore,
    exercise.hintAfterWrongAttempts,
  );
}
