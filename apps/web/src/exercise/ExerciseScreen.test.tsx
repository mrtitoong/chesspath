// @vitest-environment jsdom
// Tests ExerciseScreen's progress/"Tiếp" chrome around ExerciseBoard (C5, first-playable.md §5.2); BoardView is mocked out.
import { act } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import "../i18n";
import type { Square } from "../board/types";
import type { DisplayExercise } from "./ExerciseBoard";

const { capturedProps } = vi.hoisted(() => ({
  capturedProps: [] as Record<string, unknown>[],
}));

vi.mock("../board/BoardView", () => ({
  BoardView: (props: Record<string, unknown>) => {
    capturedProps.push(props);
    return null;
  },
}));

const { ExerciseScreen } = await import("./ExerciseScreen");

afterEach(() => {
  cleanup();
  capturedProps.length = 0;
});

function latestBoardProps() {
  return capturedProps[capturedProps.length - 1];
}

function tap(square: Square) {
  act(() => {
    (latestBoardProps().onSquareTap as (s: Square) => void)(square);
  });
}

function nextButtonDisabled() {
  return (screen.getByTestId("next-button") as HTMLButtonElement).disabled;
}

const EXERCISES: DisplayExercise[] = [
  {
    id: "ex1",
    type: "click_square",
    fen: "8/8/8/8/8/8/8/8 w - - 0 1",
    correct: { squares: ["e4"] },
    feedback: { correct: { vi: "Đúng!" } },
  },
  {
    id: "ex2",
    type: "click_square",
    fen: "8/8/8/8/8/8/8/8 w - - 0 1",
    correct: { squares: ["d4"] },
    feedback: { correct: { vi: "Đúng!" } },
  },
];

it("Tiếp is disabled until the current exercise is answered correctly", () => {
  render(<ExerciseScreen exercises={EXERCISES} />);
  expect(nextButtonDisabled()).toBe(true);
  tap("e4");
  expect(nextButtonDisabled()).toBe(false);
});

it("shows progress 1..N and advances to the next exercise, resetting answered state", () => {
  render(<ExerciseScreen exercises={EXERCISES} />);
  expect(screen.getByTestId("exercise-progress").textContent).toContain("1/2");
  tap("e4");
  fireEvent.click(screen.getByTestId("next-button"));
  expect(screen.getByTestId("exercise-progress").textContent).toContain("2/2");
  expect(nextButtonDisabled()).toBe(true);
  tap("d4");
  expect(nextButtonDisabled()).toBe(false);
});

it("calls onComplete instead of advancing past the last exercise", () => {
  const onComplete = vi.fn();
  render(<ExerciseScreen exercises={[EXERCISES[0]]} onComplete={onComplete} />);
  tap("e4");
  fireEvent.click(screen.getByTestId("next-button"));
  expect(onComplete).toHaveBeenCalledOnce();
});

it("shows an empty state instead of throwing when exercises is empty", () => {
  render(<ExerciseScreen exercises={[]} />);
  expect(screen.getByTestId("exercise-empty-state")).toBeTruthy();
  expect(screen.queryByTestId("exercise-board")).toBeNull();
});

it("starts at startIndex (C6 resume after reload)", () => {
  render(<ExerciseScreen exercises={EXERCISES} startIndex={1} />);
  expect(screen.getByTestId("exercise-progress").textContent).toContain("2/2");
});

it("nextMode=always never gates Tiếp, even on a wrong answer (C6 lesson test)", () => {
  const onComplete = vi.fn();
  const onExerciseWrong = vi.fn();
  render(
    <ExerciseScreen
      exercises={[EXERCISES[0]]}
      nextMode="always"
      onComplete={onComplete}
      onExerciseWrong={onExerciseWrong}
    />,
  );
  expect(nextButtonDisabled()).toBe(false);
  tap("a1"); // wrong answer (correct is e4)
  expect(onExerciseWrong).toHaveBeenCalledWith("ex1");
  expect(nextButtonDisabled()).toBe(false);
  fireEvent.click(screen.getByTestId("next-button"));
  expect(onComplete).toHaveBeenCalledOnce();
});

it("hintsEnabled=false suppresses the hint button after wrong attempts (C6 lesson test)", () => {
  const exercise: DisplayExercise = {
    ...EXERCISES[0],
    hint: { vi: "Gợi ý." },
    hintAfterWrongAttempts: 1,
  };
  render(<ExerciseScreen exercises={[exercise]} hintsEnabled={false} />);
  tap("a1");
  tap("a1");
  expect(screen.queryByTestId("hint-button")).toBeNull();
});
