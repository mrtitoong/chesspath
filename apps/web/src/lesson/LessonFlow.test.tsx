// @vitest-environment jsdom
// LessonFlow wires explanation -> ExerciseScreen (6 bài tập) -> ExerciseScreen
// (test, non-blocking) -> done, persisting progress via progressEvents.ts
// (C6, R-002/R-003). BoardView is mocked out, same pattern as
// ExerciseScreen.test.tsx.
import { act } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import "../i18n";
import type { Square } from "../board/types";
import type { DisplayExercise } from "../exercise/ExerciseBoard";
import { PROGRESS_STORAGE_KEY } from "../progress/progressEvents";

const { capturedProps } = vi.hoisted(() => ({
  capturedProps: [] as Record<string, unknown>[],
}));

vi.mock("../board/BoardView", () => ({
  BoardView: (props: Record<string, unknown>) => {
    capturedProps.push(props);
    return null;
  },
}));

const { LessonFlow } = await import("./LessonFlow");

afterEach(() => {
  cleanup();
  capturedProps.length = 0;
});

function tap(square: Square) {
  const boardProps = capturedProps[capturedProps.length - 1];
  act(() => {
    (boardProps.onSquareTap as (s: Square) => void)(square);
  });
}

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
  };
}

const EXERCISES: DisplayExercise[] = [
  {
    id: "ex1",
    type: "click_square",
    fen: "8/8/8/8/8/8/8/8 w - - 0 1",
    correct: { squares: ["e4"] },
  },
  {
    id: "ex2",
    type: "click_square",
    fen: "8/8/8/8/8/8/8/8 w - - 0 1",
    correct: { squares: ["a1"] },
  },
];

const TEST_QUESTIONS: DisplayExercise[] = [
  {
    id: "t1",
    type: "click_square",
    fen: "8/8/8/8/8/8/8/8 w - - 0 1",
    correct: { squares: ["f3"] },
  },
];

const EXPLANATION = [{ type: "text" as const, text: { vi: "Giải thích." } }];

it("shows the explain screen first, then starts the exercises on click", () => {
  render(
    <LessonFlow
      lessonId="l0-board-01"
      explanation={EXPLANATION}
      exercises={EXERCISES}
      storage={fakeStorage()}
    />,
  );
  expect(screen.getByTestId("lesson-explain")).toBeTruthy();
  fireEvent.click(screen.getByTestId("lesson-start-button"));
  expect(screen.getByTestId("exercise-progress").textContent).toContain("1/2");
});

it("resumes at the first incomplete exercise after reload (AC1)", () => {
  const storage = fakeStorage({
    [PROGRESS_STORAGE_KEY]: JSON.stringify({
      schemaVersion: 1,
      events: [
        {
          type: "exercise_completed",
          lessonId: "l0-board-01",
          exerciseId: "ex1",
          ts: 1,
        },
      ],
    }),
  });
  render(
    <LessonFlow
      lessonId="l0-board-01"
      explanation={EXPLANATION}
      exercises={EXERCISES}
      storage={storage}
    />,
  );
  // Resumes straight into exercises (skips explain) at exercise 2/2.
  expect(screen.queryByTestId("lesson-explain")).toBeNull();
  expect(screen.getByTestId("exercise-progress").textContent).toContain("2/2");
});

it("resumes at the first incomplete exercise, not completedIds().size, when events are out of order (Khoa review, PR #41)", () => {
  const storage = fakeStorage({
    [PROGRESS_STORAGE_KEY]: JSON.stringify({
      schemaVersion: 1,
      events: [
        // ex2 done but ex1 isn't -- a naive count would resume at 2/2
        // (skipping ex1); resume must land on ex1 (1/2) instead.
        {
          type: "exercise_completed",
          lessonId: "l0-board-01",
          exerciseId: "ex2",
          ts: 1,
        },
        // An id that isn't one of this lesson's exercises must not skew
        // the resume point either.
        {
          type: "exercise_completed",
          lessonId: "l0-board-01",
          exerciseId: "no-such-exercise",
          ts: 2,
        },
      ],
    }),
  });
  render(
    <LessonFlow
      lessonId="l0-board-01"
      explanation={EXPLANATION}
      exercises={EXERCISES}
      storage={storage}
    />,
  );
  expect(screen.queryByTestId("lesson-explain")).toBeNull();
  expect(screen.getByTestId("exercise-progress").textContent).toContain("1/2");
});

it("records lesson_test_answered with correct:true on a right test answer, and correct:false on a wrong one", () => {
  const twoTestQuestions: DisplayExercise[] = [
    TEST_QUESTIONS[0],
    {
      id: "t2",
      type: "click_square",
      fen: "8/8/8/8/8/8/8/8 w - - 0 1",
      correct: { squares: ["b2"] },
    },
  ];
  const storage = fakeStorage();
  render(
    <LessonFlow
      lessonId="l0-board-01"
      explanation={EXPLANATION}
      exercises={[EXERCISES[0]]}
      test={{ exercises: twoTestQuestions }}
      storage={storage}
    />,
  );
  fireEvent.click(screen.getByTestId("lesson-start-button"));
  tap("e4");
  fireEvent.click(screen.getByTestId("next-button"));
  tap("f3"); // correct answer for t1
  fireEvent.click(screen.getByTestId("next-button"));
  tap("a1"); // wrong answer for t2 (correct is b2)
  fireEvent.click(screen.getByTestId("next-button"));

  const saved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) as string);
  const testAnswered = saved.events.filter(
    (e: { type: string }) => e.type === "lesson_test_answered",
  );
  expect(testAnswered).toEqual([
    expect.objectContaining({ exerciseId: "t1", correct: true }),
    expect.objectContaining({ exerciseId: "t2", correct: false }),
  ]);
});

it("still reaches done after the lesson test is answered wrong 3/3 times (AC3)", () => {
  const onLessonComplete = vi.fn();
  render(
    <LessonFlow
      lessonId="l0-board-01"
      explanation={EXPLANATION}
      exercises={[EXERCISES[0]]}
      test={{ exercises: TEST_QUESTIONS }}
      onLessonComplete={onLessonComplete}
      storage={fakeStorage()}
    />,
  );
  fireEvent.click(screen.getByTestId("lesson-start-button"));
  tap("e4");
  fireEvent.click(screen.getByTestId("next-button"));
  // Test phase: "Tiếp" is never gated, even on a wrong answer.
  expect(
    (screen.getByTestId("next-button") as HTMLButtonElement).disabled,
  ).toBe(false);
  tap("a1"); // wrong answer for the test question (correct is f3)
  fireEvent.click(screen.getByTestId("next-button"));
  expect(screen.getByTestId("lesson-done")).toBeTruthy();
  expect(onLessonComplete).toHaveBeenCalledOnce();
});

it("does not crash when localStorage holds corrupted JSON (AC2)", () => {
  const storage = fakeStorage({ [PROGRESS_STORAGE_KEY]: "{not json" });
  expect(() =>
    render(
      <LessonFlow
        lessonId="l0-board-01"
        explanation={EXPLANATION}
        exercises={EXERCISES}
        storage={storage}
      />,
    ),
  ).not.toThrow();
  expect(screen.getByTestId("lesson-explain")).toBeTruthy();
});
