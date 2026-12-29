// @vitest-environment jsdom
// CheckpointScreen wires level-0's checkpoint data (10 exercises, no hints,
// graded as a whole, "x/10" + wrong list) through ExerciseScreen and the
// real gradeCheckpoint/checkCheckpointEligibility from lesson-engine (#42)
// (C10, R-004/R-002, GWT-FP-03/04). BoardView is mocked out, same pattern as
// LessonFlow.test.tsx.
import { act } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import "../i18n";
import type { Checkpoint } from "@chesspath/lesson-engine";
import type { Square } from "../board/types";
import type { DisplayExercise } from "../exercise/ExerciseBoard";

const { capturedProps } = vi.hoisted(() => ({
  capturedProps: [] as Record<string, unknown>[],
}));

vi.mock("../board/BoardView", () => ({
  BoardView: (props: Record<string, unknown>) => {
    capturedProps.push(props);
    return null;
  },
}));

const { CheckpointScreen } = await import("./CheckpointScreen");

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

const CORRECT_SQUARES: Square[] = [
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "a6",
  "a7",
  "a8",
  "b1",
  "b2",
];
const WRONG_SQUARE: Square = "h8";

const EXERCISES: DisplayExercise[] = CORRECT_SQUARES.map((square, i) => ({
  id: `c${i + 1}`,
  type: "click_square",
  fen: "8/8/8/8/8/8/8/8 w - - 0 1",
  correct: { squares: [square] },
}));

const CHECKPOINT: Checkpoint = {
  id: "level-0-checkpoint-1",
  afterLessonIds: ["l0-board-01", "l0-setup-02", "l0-king-03"],
  exerciseIds: EXERCISES.map((e) => e.id),
  passPercent: 80,
  hintsAllowed: false,
  onPass: "show-message",
};

const ALL_LESSONS_DONE = new Set(["l0-board-01", "l0-setup-02", "l0-king-03"]);

// Answers the 10 exercises in order; `correctFlags[i]` true taps the right
// square for exercise i, false taps a square that's always wrong.
function answerAll(correctFlags: boolean[]) {
  correctFlags.forEach((isCorrect, i) => {
    tap(isCorrect ? CORRECT_SQUARES[i] : WRONG_SQUARE);
    fireEvent.click(screen.getByTestId("next-button"));
  });
}

it("shows the first-attempt-scoring notice during the test (GDD core-loop §4.2)", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={ALL_LESSONS_DONE}
    />,
  );
  expect(screen.getByTestId("checkpoint-first-attempt-notice")).toBeTruthy();
});

it("shows the ineligible message with the missing lesson ids when not all afterLessonIds are done (AC2)", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={new Set(["l0-board-01"])}
    />,
  );
  expect(screen.getByTestId("checkpoint-ineligible")).toBeTruthy();
  const missing = screen.getByTestId("checkpoint-missing-lessons").textContent;
  expect(missing).toContain("l0-setup-02");
  expect(missing).toContain("l0-king-03");
});

it("ineligible screen's back-to-roadmap button only shows up with onExit, and calls it (C9 scope item 3)", () => {
  const onExit = vi.fn();
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={new Set(["l0-board-01"])}
      onExit={onExit}
    />,
  );
  fireEvent.click(screen.getByTestId("checkpoint-back-to-roadmap"));
  expect(onExit).toHaveBeenCalledTimes(1);
});

it("ineligible screen has no back-to-roadmap button without onExit", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={new Set(["l0-board-01"])}
    />,
  );
  expect(screen.queryByTestId("checkpoint-back-to-roadmap")).toBeNull();
});

it("shows resolved lesson titles (not raw ids) in the missing-lessons list when given lessonTitles (PR #44 review)", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={new Set(["l0-board-01"])}
      lessonTitles={{
        "l0-setup-02": "Cách đặt quân cờ ban đầu",
        "l0-king-03": "Vua đi như thế nào",
      }}
    />,
  );
  const missing = screen.getByTestId("checkpoint-missing-lessons").textContent;
  expect(missing).toContain("Cách đặt quân cờ ban đầu");
  expect(missing).toContain("Vua đi như thế nào");
  expect(missing).not.toContain("l0-setup-02");
});

it("shows resolved exercise prompts (not raw ids) in the wrong-answer list when given exercisePrompts (PR #44 review)", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={ALL_LESSONS_DONE}
      exercisePrompts={{ c8: "Nhấn vào ô b1.", c9: "Nhấn vào ô b2." }}
    />,
  );
  answerAll([true, true, true, true, true, true, true, false, false, false]);

  const wrongList = screen.getByTestId("checkpoint-wrong-list").textContent;
  expect(wrongList).toContain("Nhấn vào ô b1.");
  expect(wrongList).toContain("Nhấn vào ô b2.");
  expect(wrongList).not.toContain("c8");
});

it("7/10 shows no congrats and an immediate retry, not blocked (AC1)", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={ALL_LESSONS_DONE}
    />,
  );
  answerAll([true, true, true, true, true, true, true, false, false, false]);

  expect(screen.getByTestId("checkpoint-score").textContent).toContain("7/10");
  expect(screen.queryByTestId("checkpoint-pass-message")).toBeNull();
  expect(screen.getByTestId("checkpoint-fail-message")).toBeTruthy();
  expect(screen.getByTestId("checkpoint-wrong-list").children).toHaveLength(3);

  fireEvent.click(screen.getByTestId("checkpoint-retry-button"));
  // Unlimited retries: straight back into the test, not re-gated.
  expect(screen.getByTestId("exercise-progress").textContent).toContain("1/10");
});

it("8/10 shows congrats synchronously, well within 1s (AC1)", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={ALL_LESSONS_DONE}
      onPracticeMatch={() => {}}
    />,
  );
  const flags = [true, true, true, true, true, true, true, true, false, false];
  flags.slice(0, -1).forEach((isCorrect, i) => {
    tap(isCorrect ? CORRECT_SQUARES[i] : WRONG_SQUARE);
    fireEvent.click(screen.getByTestId("next-button"));
  });
  const lastIndex = flags.length - 1;
  tap(flags[lastIndex] ? CORRECT_SQUARES[lastIndex] : WRONG_SQUARE);
  const start = performance.now();
  fireEvent.click(screen.getByTestId("next-button"));
  expect(screen.getByTestId("checkpoint-pass-message")).toBeTruthy();
  expect(performance.now() - start).toBeLessThan(1000);
  expect(screen.getByTestId("checkpoint-score").textContent).toContain("8/10");
  expect(screen.getByTestId("checkpoint-practice-button")).toBeTruthy();
});

it("passPercent overridden to 100 makes 8/10 fail instead of pass (AC3)", () => {
  render(
    <CheckpointScreen
      checkpoint={{ ...CHECKPOINT, passPercent: 100 }}
      exercises={EXERCISES}
      completedLessonIds={ALL_LESSONS_DONE}
    />,
  );
  answerAll([true, true, true, true, true, true, true, true, false, false]);

  expect(screen.queryByTestId("checkpoint-pass-message")).toBeNull();
  expect(screen.getByTestId("checkpoint-fail-message")).toBeTruthy();
});

it("the practice button after passing calls onPracticeMatch (real PracticeScreen, not a placeholder; C9 scope item 4)", () => {
  const onPracticeMatch = vi.fn();
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={ALL_LESSONS_DONE}
      onPracticeMatch={onPracticeMatch}
    />,
  );
  answerAll([true, true, true, true, true, true, true, true, true, true]);
  fireEvent.click(screen.getByTestId("checkpoint-practice-button"));
  expect(onPracticeMatch).toHaveBeenCalledTimes(1);
});

it("passing screen has no practice button without onPracticeMatch (Khoa #58 non-blocker 1)", () => {
  render(
    <CheckpointScreen
      checkpoint={CHECKPOINT}
      exercises={EXERCISES}
      completedLessonIds={ALL_LESSONS_DONE}
    />,
  );
  answerAll([true, true, true, true, true, true, true, true, true, true]);
  expect(screen.getByTestId("checkpoint-pass-message")).toBeTruthy();
  expect(screen.queryByTestId("checkpoint-practice-button")).toBeNull();
});
