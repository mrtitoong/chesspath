import { applyUci, createGame, legalMoves } from "@chesspath/chess-core";
import { describe, expect, it } from "vitest";
import { createRepoContentLoader } from "../../node";
import {
  evaluateMoveAttempt,
  isMoveExercise,
  type MoveExercise,
} from "../move";

// Table-driven against the real, authored content (data/content/level-0),
// same approach as piece-placement.test.ts -- never hand-invented fixture
// JSON. l0-king-03-ex1..ex4 are the "move" (no placePiece) exercises; ex5/
// ex6 are true_false and test1-3 are click_square, out of this slice.
const loader = createRepoContentLoader();
const lesson = loader.loadLesson("l0-king-03");
const moveExercises = lesson.exercises.filter(isMoveExercise);

describe("isMoveExercise against real l0-king-03 content", () => {
  it("picks out exactly ex1-ex4 (move, no placePiece), not true_false/click_square", () => {
    expect(moveExercises.map((e) => e.id).sort()).toEqual(
      [
        "l0-king-03-ex1",
        "l0-king-03-ex2",
        "l0-king-03-ex3",
        "l0-king-03-ex4",
      ].sort(),
    );
  });

  it("returns false for a type: move exercise that has placePiece (l0-setup-02-ex1, Khoa review on #53)", () => {
    const placePieceLesson = loader.loadLesson("l0-setup-02");
    const exercise = placePieceLesson.exercises.find(
      (e) => e.id === "l0-setup-02-ex1",
    );
    if (!exercise) throw new Error("fixture l0-setup-02-ex1 should exist");
    expect(exercise.type).toBe("move");
    expect(isMoveExercise(exercise)).toBe(false);
  });
});

describe("evaluateMoveAttempt against real l0-king-03 move exercises", () => {
  it.each(
    moveExercises.map((exercise) => [exercise.id, exercise as MoveExercise]),
  )(
    "%s: the accepted uci is correct and returns chess-core's resulting fen",
    (_id, exercise) => {
      const uci = exercise.correct.steps[0].accepted[0];
      const result = evaluateMoveAttempt(exercise, uci, 0);
      const created = createGame(exercise.fen);
      if (!created.ok) throw new Error("fixture fen should be valid");
      const applied = applyUci(created.game, uci);
      if (!applied.ok) throw new Error("fixture accepted move should be legal");
      expect(result).toEqual({ status: "correct", uci, fen: applied.game.fen });
    },
  );

  it.each(
    moveExercises.map((exercise) => [exercise.id, exercise as MoveExercise]),
  )(
    "%s: a different legal move is a wrong attempt, not correct",
    (_id, exercise) => {
      const accepted = exercise.correct.steps[0].accepted[0];
      const created = createGame(exercise.fen);
      if (!created.ok) throw new Error("fixture fen should be valid");
      const alternative = legalMoves(created.game).find(
        (move) => `${move.from}${move.to}` !== accepted,
      );
      if (!alternative)
        throw new Error("fixture should have another legal move");
      const uci = `${alternative.from}${alternative.to}`;
      const result = evaluateMoveAttempt(exercise, uci, 0);
      expect(result).toEqual({
        status: "wrong",
        wrongAttempts: 1,
        hintAvailable: false,
      });
    },
  );

  it("rejects a chess-illegal uci (moving into check), not a wrong attempt: ex4's king can't pass through f5, the black rook on f8 controls it", () => {
    const exercise = moveExercises.find((e) => e.id === "l0-king-03-ex4");
    if (!exercise) throw new Error("fixture l0-king-03-ex4 should exist");
    const result = evaluateMoveAttempt(exercise, "e4f5", 0);
    expect(result).toEqual({ status: "rejected", uci: "e4f5" });
  });

  it("rejects a malformed uci instead of throwing", () => {
    const exercise = moveExercises[0];
    const result = evaluateMoveAttempt(exercise, "z9z9", 0);
    expect(result).toEqual({ status: "rejected", uci: "z9z9" });
  });

  it("makes the hint available once wrong attempts reach the exercise's own hintAfterWrongAttempts (data-driven, not hard-coded)", () => {
    const exercise = moveExercises.find((e) => e.id === "l0-king-03-ex1");
    if (!exercise) throw new Error("fixture l0-king-03-ex1 should exist");
    expect(exercise.hintAfterWrongAttempts).toBe(2);

    const first = evaluateMoveAttempt(exercise, "e4d3", 0);
    expect(first).toEqual({
      status: "wrong",
      wrongAttempts: 1,
      hintAvailable: false,
    });

    const second = evaluateMoveAttempt(exercise, "e4d3", 1);
    expect(second).toEqual({
      status: "wrong",
      wrongAttempts: 2,
      hintAvailable: true,
    });
  });
});
