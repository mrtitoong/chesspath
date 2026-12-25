// @vitest-environment jsdom
// App loads level-0 via createWebContentLoader().loadLevel(id), then its
// lessons, and must show a retry affordance on any failure, not just
// ContentNotFoundError (Khoa review, PR #41 df7e46c) -- the loader and
// LessonFlow/CheckpointScreen are mocked out here so this only exercises
// App's own loading/error/retry state, not checkpoint logic (covered by
// CheckpointScreen.test.tsx) or lesson flow (LessonFlow.test.tsx).
import { act } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import "./i18n";

const { loadLevel, loadLesson, loadExercise } = vi.hoisted(() => ({
  loadLevel: vi.fn(),
  loadLesson: vi.fn(),
  loadExercise: vi.fn(),
}));

vi.mock("./content/webContentLoader", () => ({
  createWebContentLoader: () => ({ loadLevel, loadLesson, loadExercise }),
}));

vi.mock("./lesson/LessonFlow", () => ({
  LessonFlow: () => <div data-testid="lesson-flow" />,
}));

vi.mock("./checkpoint/CheckpointScreen", () => ({
  CheckpointScreen: () => <div data-testid="checkpoint-screen" />,
}));

const { default: App } = await import("./App");

const RESOLVED_LESSON = {
  id: "l0-board-01",
  levelId: "level-0",
  exerciseIds: [],
  exercises: [],
  explanation: [],
};
const LEVEL_NO_CHECKPOINT = { id: "level-0", lessonIds: ["l0-board-01"] };

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  loadLevel.mockReset();
  loadLesson.mockReset();
  loadExercise.mockReset();
});

it("shows a loading state, then the lesson once it resolves", async () => {
  loadLevel.mockResolvedValue(LEVEL_NO_CHECKPOINT);
  loadLesson.mockResolvedValue(RESOLVED_LESSON);
  render(<App />);
  expect(screen.getByTestId("lesson-loading")).toBeTruthy();
  await waitFor(() => expect(screen.getByTestId("lesson-flow")).toBeTruthy());
});

it("shows lesson.load_failed and a working retry button on any load error", async () => {
  loadLevel.mockRejectedValueOnce(new Error("network blew up"));
  loadLevel.mockResolvedValueOnce(LEVEL_NO_CHECKPOINT);
  loadLesson.mockResolvedValue(RESOLVED_LESSON);
  render(<App />);
  await waitFor(() =>
    expect(screen.getByTestId("lesson-load-error")).toBeTruthy(),
  );
  expect(loadLevel).toHaveBeenCalledTimes(1);

  await act(async () => {
    fireEvent.click(screen.getByTestId("lesson-load-retry"));
  });
  await waitFor(() => expect(screen.getByTestId("lesson-flow")).toBeTruthy());
  expect(loadLevel).toHaveBeenCalledTimes(2);
});
