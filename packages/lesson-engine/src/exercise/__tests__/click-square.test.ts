import { describe, expect, it } from "vitest";
import { createRepoContentLoader } from "../../node";
import {
  evaluateSquareClick,
  isClickSquareExercise,
  type ClickSquareExercise,
} from "../click-square";

const loader = createRepoContentLoader();

// l0-board-01 covers single-square click_square ("Chạm vào ô e4");
// l0-setup-02 covers multi-square click_square ("Chạm vào hàng đó" = a2..h2).
const board01 = loader.loadLesson("l0-board-01");
const setup02 = loader.loadLesson("l0-setup-02");
const allExercises = [
  ...board01.exercises,
  ...(board01.test?.exercises ?? []),
  ...setup02.exercises,
  ...(setup02.test?.exercises ?? []),
];
const clickSquareExercises = allExercises.filter(isClickSquareExercise);

describe("isClickSquareExercise against real content", () => {
  it("picks out exactly the click_square exercises, not move or true_false", () => {
    expect(clickSquareExercises.map((e) => e.id).sort()).toEqual(
      [
        "l0-board-01-ex1",
        "l0-board-01-ex2",
        "l0-board-01-ex3",
        "l0-board-01-ex4",
        "l0-board-01-ex5",
        "l0-board-01-test1",
        "l0-board-01-test2",
        "l0-setup-02-ex6",
        "l0-setup-02-test3",
      ].sort(),
    );
  });

  it("includes the multi-square 'row' exercises, not just single squares", () => {
    const row = clickSquareExercises.find((e) => e.id === "l0-setup-02-ex6");
    expect(row?.correct.squares).toEqual([
      "a2",
      "b2",
      "c2",
      "d2",
      "e2",
      "f2",
      "g2",
      "h2",
    ]);
  });
});

describe("evaluateSquareClick against real click_square exercises", () => {
  it.each(
    clickSquareExercises.map(
      (exercise) => [exercise.id, exercise as ClickSquareExercise] as const,
    ),
  )("%s: tapping any square in correct.squares is correct", (_id, exercise) => {
    for (const square of exercise.correct.squares) {
      expect(evaluateSquareClick(exercise, square, 0)).toEqual({
        status: "correct",
        square,
      });
    }
  });

  it.each(
    clickSquareExercises.map(
      (exercise) => [exercise.id, exercise as ClickSquareExercise] as const,
    ),
  )(
    "%s: tapping a square outside correct.squares counts 1 wrong attempt",
    (_id, exercise) => {
      const wrongSquare = exercise.correct.squares.includes("h1") ? "a8" : "h1";
      expect(evaluateSquareClick(exercise, wrongSquare, 0)).toEqual({
        status: "wrong",
        wrongAttempts: 1,
        hintAvailable: false,
      });
    },
  );

  it("makes the hint available once wrong attempts reach the exercise's own hintAfterWrongAttempts (data-driven)", () => {
    const exercise = clickSquareExercises[0];
    expect(exercise.hintAfterWrongAttempts).toBe(2);
    const wrongSquare = exercise.correct.squares.includes("h1") ? "a8" : "h1";
    const first = evaluateSquareClick(exercise, wrongSquare, 0);
    expect(first).toEqual({
      status: "wrong",
      wrongAttempts: 1,
      hintAvailable: false,
    });
    const second = evaluateSquareClick(exercise, wrongSquare, 1);
    expect(second).toEqual({
      status: "wrong",
      wrongAttempts: 2,
      hintAvailable: true,
    });
  });
});
