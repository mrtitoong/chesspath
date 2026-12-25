// @vitest-environment jsdom
// App loads the real lesson via createWebContentLoader().loadLesson(id) and
// must show a retry affordance on any failure, not just ContentNotFoundError
// (Khoa review, PR #41 df7e46c) -- the loader and LessonFlow are mocked out
// here so this only exercises App's own loading/error/retry state.
import { act } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import "./i18n";

const { loadLesson } = vi.hoisted(() => ({
  loadLesson: vi.fn(),
}));

vi.mock("./content/webContentLoader", () => ({
  createWebContentLoader: () => ({ loadLesson }),
}));

vi.mock("./lesson/LessonFlow", () => ({
  LessonFlow: () => <div data-testid="lesson-flow" />,
}));

const { default: App } = await import("./App");

afterEach(() => {
  cleanup();
  loadLesson.mockReset();
});

const RESOLVED_LESSON = { id: "l0-board-01", exercises: [], explanation: [] };

it("shows a loading state, then the lesson once it resolves", async () => {
  loadLesson.mockResolvedValue(RESOLVED_LESSON);
  render(<App />);
  expect(screen.getByTestId("lesson-loading")).toBeTruthy();
  await waitFor(() => expect(screen.getByTestId("lesson-flow")).toBeTruthy());
});

it("shows lesson.load_failed and a working retry button on any load error", async () => {
  loadLesson.mockRejectedValueOnce(new Error("network blew up"));
  loadLesson.mockResolvedValueOnce(RESOLVED_LESSON);
  render(<App />);
  await waitFor(() =>
    expect(screen.getByTestId("lesson-load-error")).toBeTruthy(),
  );
  expect(loadLesson).toHaveBeenCalledTimes(1);

  await act(async () => {
    fireEvent.click(screen.getByTestId("lesson-load-retry"));
  });
  await waitFor(() => expect(screen.getByTestId("lesson-flow")).toBeTruthy());
  expect(loadLesson).toHaveBeenCalledTimes(2);
});
