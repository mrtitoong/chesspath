import type { Exercise } from "../content/types";

// content/types.ts keeps Exercise structural since shape varies by `type`
// (that package only resolves ids, it doesn't interpret exercise
// semantics). This narrows to a "move"-type exercise where the learner
// places a single piece by tapping a square (docs/gdd/first-playable.md,
// Lan's onSquareTap decision — replaces a drag-from-tray).
export interface PiecePlacementExercise extends Exercise {
  placePiece: string;
  correct: { squares: string[] };
  hintAfterWrongAttempts?: number;
}

export function isPiecePlacementExercise(
  exercise: Exercise,
): exercise is PiecePlacementExercise {
  const correct = (exercise as { correct?: { squares?: unknown } }).correct;
  return (
    exercise.type === "move" &&
    typeof (exercise as { placePiece?: unknown }).placePiece === "string" &&
    Array.isArray(correct?.squares)
  );
}

export type SquareTapResult =
  | { status: "correct"; piece: string; square: string }
  | { status: "wrong"; wrongAttempts: number; hintAvailable: boolean };

const DEFAULT_HINT_AFTER_WRONG_ATTEMPTS = 2;

// Pure logic for the "đặt quân" (piece placement) slice of C4: no board
// access, no rendering, no localized text (that's the caller's job, via the
// exercise's own feedback/localization fields). Tapping the right square
// says to show `placePiece` there; tapping any other square says to show
// nothing (GDD: "không giữ quân sai trên bàn") and counts one wrong
// attempt, surfacing whether that attempt has crossed the hint threshold
// (docs/gdd/first-playable.md, core-loop.md §4.3).
export function evaluateSquareTap(
  exercise: PiecePlacementExercise,
  square: string,
  wrongAttemptsBefore: number,
): SquareTapResult {
  if (exercise.correct.squares.includes(square)) {
    return { status: "correct", piece: exercise.placePiece, square };
  }
  const wrongAttempts = wrongAttemptsBefore + 1;
  const threshold =
    exercise.hintAfterWrongAttempts ?? DEFAULT_HINT_AFTER_WRONG_ATTEMPTS;
  return {
    status: "wrong",
    wrongAttempts,
    hintAvailable: wrongAttempts >= threshold,
  };
}
