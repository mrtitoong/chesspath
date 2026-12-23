import { describe, expect, it } from "vitest";
import { createRepoContentLoader } from "../../node";
import {
  evaluateTrueFalseAnswer,
  isTrueFalseExercise,
  type TrueFalseExercise,
} from "../true-false";

const loader = createRepoContentLoader();
const lesson = loader.loadLesson("l0-board-01");
const allExercises = [...lesson.exercises, ...(lesson.test?.exercises ?? [])];
const trueFalseExercises = allExercises.filter(isTrueFalseExercise);

describe("isTrueFalseExercise against real l0-board-01 content", () => {
  it("picks out exactly the true_false exercises, not click_square", () => {
    expect(trueFalseExercises.map((e) => e.id).sort()).toEqual(
      ["l0-board-01-ex6", "l0-board-01-test3"].sort(),
    );
  });
});

describe("evaluateTrueFalseAnswer against real true_false exercises", () => {
  it.each(
    trueFalseExercises.map(
      (exercise) => [exercise.id, exercise as TrueFalseExercise] as const,
    ),
  )("%s: answering with correct.answer is correct", (_id, exercise) => {
    expect(
      evaluateTrueFalseAnswer(exercise, exercise.correct.answer, 0),
    ).toEqual({
      status: "correct",
      answer: exercise.correct.answer,
    });
  });

  it.each(
    trueFalseExercises.map(
      (exercise) => [exercise.id, exercise as TrueFalseExercise] as const,
    ),
  )(
    "%s: answering with the opposite of correct.answer counts 1 wrong attempt",
    (_id, exercise) => {
      expect(
        evaluateTrueFalseAnswer(exercise, !exercise.correct.answer, 0),
      ).toEqual({ status: "wrong", wrongAttempts: 1, hintAvailable: false });
    },
  );

  it("makes the hint available once wrong attempts reach the exercise's own hintAfterWrongAttempts (data-driven)", () => {
    const exercise = trueFalseExercises[0];
    expect(exercise.hintAfterWrongAttempts).toBe(2);
    const first = evaluateTrueFalseAnswer(
      exercise,
      !exercise.correct.answer,
      0,
    );
    expect(first).toEqual({
      status: "wrong",
      wrongAttempts: 1,
      hintAvailable: false,
    });
    const second = evaluateTrueFalseAnswer(
      exercise,
      !exercise.correct.answer,
      1,
    );
    expect(second).toEqual({
      status: "wrong",
      wrongAttempts: 2,
      hintAvailable: true,
    });
  });
});
