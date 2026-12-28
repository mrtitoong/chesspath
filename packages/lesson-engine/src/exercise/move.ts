import { applyUci, createGame } from "@chesspath/chess-core";
import type { Exercise } from "../content/types";
import { evaluateWrongAttempt, type WrongAttemptResult } from "./wrong-attempt";

export interface MoveStep {
  accepted: string[];
  reply?: string;
}

// A "move"-type exercise WITHOUT placePiece (data/schemas/exercise.schema.json
// $comment on the `move` variant): the learner makes a real chess move,
// checked against correct.steps[i].accepted (UCI), unlike the placePiece
// variant handled by piece-placement.ts. ex1-4 in l0-king-03 are each a
// single step; multi-step scripted sequences aren't needed by current
// content and aren't handled here (Khoa-approved direction, R-003).
export interface MoveExercise extends Exercise {
  fen: string;
  correct: { steps: MoveStep[] };
  hintAfterWrongAttempts?: number;
}

export function isMoveExercise(exercise: Exercise): exercise is MoveExercise {
  const ex = exercise as {
    fen?: unknown;
    placePiece?: unknown;
    correct?: { steps?: unknown };
  };
  return (
    exercise.type === "move" &&
    typeof ex.fen === "string" &&
    ex.placePiece === undefined &&
    Array.isArray(ex.correct?.steps) &&
    ex.correct!.steps.length > 0
  );
}

export type MoveAttemptResult =
  | { status: "correct"; uci: string; fen: string }
  | { status: "rejected"; uci: string }
  | WrongAttemptResult;

// A chess-illegal or malformed uci "can't be carried out" -- same principle
// as an off-board/occupied tap in piece-placement.ts's evaluateSquareTap --
// so it's rejected: no wrong attempt, no "sai" feedback (core-loop.md §4.3).
// Only a legal move that doesn't match correct.steps[0].accepted counts as a
// real wrong attempt, surfacing whether it has crossed the hint threshold.
export function evaluateMoveAttempt(
  exercise: MoveExercise,
  uci: string,
  wrongAttemptsBefore: number,
): MoveAttemptResult {
  const created = createGame(exercise.fen);
  if (!created.ok) {
    return { status: "rejected", uci };
  }
  const applied = applyUci(created.game, uci);
  if (!applied.ok) {
    return { status: "rejected", uci };
  }
  if (exercise.correct.steps[0].accepted.includes(uci)) {
    return { status: "correct", uci, fen: applied.game.fen };
  }
  return evaluateWrongAttempt(
    wrongAttemptsBefore,
    exercise.hintAfterWrongAttempts,
  );
}
