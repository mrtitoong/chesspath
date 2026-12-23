import { describe, expect, it } from "vitest";
import { createRepoContentLoader } from "../../node";
import {
  evaluateSquareTap,
  isPiecePlacementExercise,
  type PiecePlacementExercise,
} from "../piece-placement";

// Table-driven against the real, authored content (data/content/level-0),
// per the C4 AC ("unit test dạng bảng, dữ liệu từ data/examples") — never
// hand-invented fixture JSON. l0-setup-02 is the "Cách đặt quân" lesson:
// ex1-ex5 + test1/test2 are placePiece exercises, ex6/test3 are
// click_square (out of this slice's scope, excluded below).
const loader = createRepoContentLoader();
const lesson = loader.loadLesson("l0-setup-02");
const allExercises = [...lesson.exercises, ...(lesson.test?.exercises ?? [])];
const placementExercises = allExercises.filter(isPiecePlacementExercise);

describe("isPiecePlacementExercise against real l0-setup-02 content", () => {
  it("picks out exactly the placePiece (move-type) exercises, not click_square", () => {
    expect(placementExercises.map((e) => e.id).sort()).toEqual(
      [
        "l0-setup-02-ex1",
        "l0-setup-02-ex2",
        "l0-setup-02-ex3",
        "l0-setup-02-ex4",
        "l0-setup-02-ex5",
        "l0-setup-02-test1",
        "l0-setup-02-test2",
      ].sort(),
    );
  });
});

describe("evaluateSquareTap against real l0-setup-02 placePiece exercises", () => {
  it.each(
    placementExercises.map((exercise) => [
      exercise.id,
      exercise as PiecePlacementExercise,
    ]),
  )(
    "%s: tapping its own correct square shows placePiece and no wrong attempt",
    (_id, exercise) => {
      const correctSquare = exercise.correct.squares[0];
      const result = evaluateSquareTap(exercise, correctSquare, 0);
      expect(result).toEqual({
        status: "correct",
        piece: exercise.placePiece,
        square: correctSquare,
      });
    },
  );

  it.each(
    placementExercises.map((exercise) => [
      exercise.id,
      exercise as PiecePlacementExercise,
    ]),
  )(
    "%s: tapping a square that isn't correct.squares does not place a piece and counts 1 wrong attempt",
    (_id, exercise) => {
      // a square outside every exercise's single-square correct.squares
      const wrongSquare = exercise.correct.squares.includes("h8") ? "h1" : "h8";
      const result = evaluateSquareTap(exercise, wrongSquare, 0);
      expect(result).toEqual({
        status: "wrong",
        wrongAttempts: 1,
        hintAvailable: false,
      });
    },
  );

  it.each(
    placementExercises.map((exercise) => [
      exercise.id,
      exercise as PiecePlacementExercise,
    ]),
  )(
    "%s: tapping a square that already has a piece (per fen) is rejected, not a wrong attempt",
    (_id, exercise) => {
      // a2 is occupied by a White pawn in every l0-setup-02 placePiece
      // exercise's fen, and is never one of their correct.squares.
      const result = evaluateSquareTap(exercise, "a2", 0);
      expect(result).toEqual({ status: "rejected", square: "a2" });
    },
  );

  it("rejects an out-of-board square (bad rank) instead of counting a wrong attempt or throwing (core-loop.md §4.3)", () => {
    const exercise = placementExercises[0];
    const result = evaluateSquareTap(exercise, "e9", 0);
    expect(result).toEqual({ status: "rejected", square: "e9" });
  });

  it("makes the hint available once wrong attempts reach the exercise's own hintAfterWrongAttempts (data-driven, not hard-coded)", () => {
    const exercise = placementExercises[0];
    expect(exercise.hintAfterWrongAttempts).toBe(2);

    const first = evaluateSquareTap(exercise, "h8", 0);
    expect(first).toEqual({
      status: "wrong",
      wrongAttempts: 1,
      hintAvailable: false,
    });

    const second = evaluateSquareTap(exercise, "h8", 1);
    expect(second).toEqual({
      status: "wrong",
      wrongAttempts: 2,
      hintAvailable: true,
    });
  });
});
