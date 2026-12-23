import type { Exercise } from "../content/types";

// content/types.ts keeps Exercise structural since shape varies by `type`
// (that package only resolves ids, it doesn't interpret exercise
// semantics). This narrows to a "move"-type exercise where the learner
// places a single piece by tapping a square (docs/gdd/first-playable.md,
// Lan's onSquareTap decision — replaces a drag-from-tray).
export interface PiecePlacementExercise extends Exercise {
  fen: string;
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
    typeof (exercise as { fen?: unknown }).fen === "string" &&
    typeof (exercise as { placePiece?: unknown }).placePiece === "string" &&
    Array.isArray(correct?.squares)
  );
}

export type SquareTapResult =
  | { status: "correct"; piece: string; square: string }
  | { status: "rejected"; square: string }
  | { status: "wrong"; wrongAttempts: number; hintAvailable: boolean };

const DEFAULT_HINT_AFTER_WRONG_ATTEMPTS = 2;

// Reads only the piece-placement field of a FEN (before the first space),
// no need for chess-core here: this just answers "is this square occupied
// right now", not whether a move is legal.
function isSquareOccupied(fen: string, square: string): boolean {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = Number(square[1]);
  const ranks = fen.split(" ")[0].split("/");
  const rankSquares = ranks[8 - rank];
  let fileCursor = 0;
  for (const char of rankSquares) {
    if (/\d/.test(char)) {
      fileCursor += Number(char);
    } else {
      if (fileCursor === file) {
        return true;
      }
      fileCursor += 1;
    }
  }
  return false;
}

// Pure logic for the "đặt quân" (piece placement) slice of C4: no board
// access, no rendering, no localized text (that's the caller's job, via the
// exercise's own feedback/localization fields). Tapping the right square
// says to show `placePiece` there. Tapping a square that already holds a
// piece (per the exercise's own FEN) is an action that can't be carried
// out — same principle as an illegal move elsewhere in the app — so it's
// "rejected": no wrong attempt, no "sai" feedback (Khoa review on #24,
// citing core-loop.md §4.3 and first-playable.md, Lan 21–22/12). Only a
// wrong tap on an empty square counts as 1 wrong attempt, surfacing
// whether that attempt has crossed the hint threshold
// (docs/gdd/first-playable.md, core-loop.md §4.3).
export function evaluateSquareTap(
  exercise: PiecePlacementExercise,
  square: string,
  wrongAttemptsBefore: number,
): SquareTapResult {
  if (exercise.correct.squares.includes(square)) {
    return { status: "correct", piece: exercise.placePiece, square };
  }
  if (isSquareOccupied(exercise.fen, square)) {
    return { status: "rejected", square };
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
