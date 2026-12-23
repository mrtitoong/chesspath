import type { Exercise } from "../content/types";
import { evaluateWrongAttempt, type WrongAttemptResult } from "./wrong-attempt";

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
  | WrongAttemptResult;

// A stray/garbled tap coordinate outside a1-h8 isn't a real square.
function isValidSquare(square: string): boolean {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = Number(square[1]);
  return (
    file >= 0 && file <= 7 && Number.isInteger(rank) && rank >= 1 && rank <= 8
  );
}

// Reads only the piece-placement field of a FEN (before the first space),
// no need for chess-core here: this just answers "is this square occupied
// right now", not whether a move is legal. Caller already checked
// isValidSquare before reaching here.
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
// piece, or an invalid/off-board square string, is an action that can't be
// carried out — same principle as an illegal move elsewhere in the app — so
// it's "rejected": no wrong attempt, no "sai" feedback (Khoa review on #24
// and #30, citing core-loop.md §4.3 and first-playable.md, Lan 21–22/12,
// 01/12, 23/12). Only a wrong tap on a square that's validly on the board
// and empty-but-incorrect counts as 1 wrong attempt, surfacing whether that
// attempt has crossed the hint threshold (docs/gdd/first-playable.md,
// core-loop.md §4.3).
export function evaluateSquareTap(
  exercise: PiecePlacementExercise,
  square: string,
  wrongAttemptsBefore: number,
): SquareTapResult {
  if (!isValidSquare(square)) {
    return { status: "rejected", square };
  }
  if (exercise.correct.squares.includes(square)) {
    return { status: "correct", piece: exercise.placePiece, square };
  }
  if (isSquareOccupied(exercise.fen, square)) {
    return { status: "rejected", square };
  }
  return evaluateWrongAttempt(
    wrongAttemptsBefore,
    exercise.hintAfterWrongAttempts,
  );
}
