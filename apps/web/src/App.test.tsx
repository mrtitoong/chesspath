// @vitest-environment jsdom
// Exercises App's own loading/error/retry/navigation state; LessonFlow,
// CheckpointScreen and PracticeScreen are mocked (own test files cover
// them). RoadmapScreen is real here since it's what this task adds.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
  LessonFlow: ({ onLessonComplete }: { onLessonComplete?: () => void }) => (
    <button data-testid="lesson-flow" onClick={onLessonComplete} />
  ),
}));

vi.mock("./checkpoint/CheckpointScreen", () => ({
  CheckpointScreen: () => <button data-testid="checkpoint-screen" />,
}));

vi.mock("./practice/PracticeScreen", () => ({
  PracticeScreen: ({ onExit }: { onExit?: () => void }) => (
    <button data-testid="practice-screen" onClick={onExit} />
  ),
}));

const { default: App } = await import("./App");

const RESOLVED_LESSON = {
  id: "l0-board-01",
  levelId: "level-0",
  exerciseIds: ["l0-board-01-ex1"],
  exercises: [],
  explanation: [],
};
const LEVEL_NO_CHECKPOINT = { id: "level-0", lessonIds: ["l0-board-01"] };
const LEVEL_WITH_CHECKPOINT_AND_PRACTICE = {
  id: "level-0",
  lessonIds: ["l0-board-01"],
  checkpoints: [
    {
      id: "level-0-checkpoint-1",
      afterLessonIds: ["l0-board-01"],
      exerciseIds: [],
      passPercent: 80,
      onPass: "show-message",
    },
  ],
  practice: { aiLevelId: "ai-level-1" },
};
const LEVEL_WITH_UNKNOWN_AI_LEVEL = {
  id: "level-0",
  lessonIds: ["l0-board-01"],
  practice: { aiLevelId: "no-such-ai-level" },
};

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  loadLevel.mockReset();
  loadLesson.mockReset();
  loadExercise.mockReset();
  vi.restoreAllMocks();
});

it("shows a loading state, then the roadmap, then the lesson once it's selected (C9)", async () => {
  loadLevel.mockResolvedValue(LEVEL_NO_CHECKPOINT);
  loadLesson.mockResolvedValue(RESOLVED_LESSON);
  render(<App />);
  expect(screen.getByTestId("lesson-loading")).toBeTruthy();
  await screen.findByTestId("roadmap-screen");
  fireEvent.click(screen.getByTestId("lesson-select-l0-board-01"));
  expect(screen.getByTestId("lesson-flow")).toBeTruthy();
});

it("shows lesson.load_failed and a working retry button on any load error", async () => {
  loadLevel.mockRejectedValueOnce(new Error("network blew up"));
  loadLevel.mockResolvedValueOnce(LEVEL_NO_CHECKPOINT);
  loadLesson.mockResolvedValue(RESOLVED_LESSON);
  render(<App />);
  await screen.findByTestId("lesson-load-error");
  expect(loadLevel).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByTestId("lesson-load-retry"));
  await screen.findByTestId("roadmap-screen");
  expect(loadLevel).toHaveBeenCalledTimes(2);
});

it("practice-match button opens PracticeScreen and returns to roadmap on exit (GWT-R009-01 b); finishing a lesson enters the checkpoint", async () => {
  loadLevel.mockResolvedValue(LEVEL_WITH_CHECKPOINT_AND_PRACTICE);
  loadLesson.mockResolvedValue(RESOLVED_LESSON);
  loadExercise.mockResolvedValue({ id: "ex1", type: "click_square" });
  render(<App />);
  await screen.findByTestId("roadmap-screen");

  fireEvent.click(screen.getByTestId("practice-match-button"));
  expect(screen.getByTestId("practice-screen")).toBeTruthy();
  fireEvent.click(screen.getByTestId("practice-screen"));
  await screen.findByTestId("roadmap-screen");

  fireEvent.click(screen.getByTestId("lesson-select-l0-board-01"));
  fireEvent.click(screen.getByTestId("lesson-flow"));
  await screen.findByTestId("checkpoint-screen");
});

it("logs an error instead of silently failing when practice.aiLevelId matches no AiLevelConfig (C9 scope item 3)", async () => {
  loadLevel.mockResolvedValue(LEVEL_WITH_UNKNOWN_AI_LEVEL);
  loadLesson.mockResolvedValue(RESOLVED_LESSON);
  render(<App />);
  await screen.findByTestId("roadmap-screen");

  fireEvent.click(screen.getByTestId("practice-match-button"));
  expect(screen.queryByTestId("practice-screen")).toBeNull();
  expect(console.error).toHaveBeenCalledWith(
    expect.stringContaining("no-such-ai-level"),
  );
});
