import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  appendEvent,
  completedExerciseIds,
  emptyProgress,
  isLessonCompleted,
  isLessonTestCompleted,
  loadProgress,
  parseProgress,
  saveProgress,
} from "./progressEvents";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("returns an empty progress state for no stored value", () => {
  expect(parseProgress(null)).toEqual(emptyProgress());
});

it("resets to empty progress on invalid JSON instead of throwing", () => {
  expect(parseProgress("{not json")).toEqual(emptyProgress());
  expect(console.error).toHaveBeenCalled();
});

it("resets to empty progress when the parsed shape has no events array", () => {
  expect(parseProgress(JSON.stringify({ schemaVersion: 1 }))).toEqual(
    emptyProgress(),
  );
  expect(parseProgress(JSON.stringify([1, 2, 3]))).toEqual(emptyProgress());
});

it("drops only the malformed events, keeping the valid ones", () => {
  const raw = JSON.stringify({
    schemaVersion: 1,
    events: [
      {
        type: "exercise_completed",
        lessonId: "l0-board-01",
        exerciseId: "ex1",
        ts: 1,
      },
      "not an event object",
      { type: "exercise_completed", lessonId: "l0-board-01", ts: 2 },
      {
        type: "exercise_completed",
        lessonId: "l0-board-01",
        exerciseId: "ex2",
        ts: 3,
      },
    ],
  });
  const state = parseProgress(raw);
  expect(state.events).toHaveLength(2);
  expect(completedExerciseIds(state, "l0-board-01")).toEqual(
    new Set(["ex1", "ex2"]),
  );
  expect(console.error).toHaveBeenCalled();
});

it("appendEvent returns a new state without mutating the original", () => {
  const before = emptyProgress();
  const after = appendEvent(before, {
    type: "exercise_completed",
    lessonId: "l0-board-01",
    exerciseId: "ex1",
    ts: 1,
  });
  expect(before.events).toHaveLength(0);
  expect(after.events).toHaveLength(1);
});

it("completedExerciseIds only counts events for the given lesson", () => {
  const state = {
    schemaVersion: 1,
    events: [
      {
        type: "exercise_completed" as const,
        lessonId: "l0-board-01",
        exerciseId: "ex1",
        ts: 1,
      },
      {
        type: "exercise_completed" as const,
        lessonId: "other-lesson",
        exerciseId: "ex1",
        ts: 2,
      },
    ],
  };
  expect(completedExerciseIds(state, "l0-board-01")).toEqual(new Set(["ex1"]));
});

it("isLessonTestCompleted finds a lesson_test_completed event for the lesson", () => {
  const state = {
    schemaVersion: 1,
    events: [
      {
        type: "lesson_test_completed" as const,
        lessonId: "l0-board-01",
        ts: 1,
      },
    ],
  };
  expect(isLessonTestCompleted(state, "l0-board-01")).toBe(true);
  expect(isLessonTestCompleted(state, "other-lesson")).toBe(false);
});

it("isLessonCompleted requires every exercise id done, and the test too when the lesson has one", () => {
  const state = {
    schemaVersion: 1,
    events: [
      {
        type: "exercise_completed" as const,
        lessonId: "l0-setup-02",
        exerciseId: "ex1",
        ts: 1,
      },
      {
        type: "exercise_completed" as const,
        lessonId: "l0-setup-02",
        exerciseId: "ex2",
        ts: 2,
      },
    ],
  };
  // Missing an exercise.
  expect(
    isLessonCompleted(state, "l0-setup-02", ["ex1", "ex2", "ex3"], false),
  ).toBe(false);
  // All exercises done, no test required.
  expect(isLessonCompleted(state, "l0-setup-02", ["ex1", "ex2"], false)).toBe(
    true,
  );
  // All exercises done but the lesson has a test that hasn't been completed.
  expect(isLessonCompleted(state, "l0-setup-02", ["ex1", "ex2"], true)).toBe(
    false,
  );

  const withTest = appendEvent(state, {
    type: "lesson_test_completed",
    lessonId: "l0-setup-02",
    ts: 3,
  });
  expect(isLessonCompleted(withTest, "l0-setup-02", ["ex1", "ex2"], true)).toBe(
    true,
  );
});

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
  };
}

it("loadProgress/saveProgress round-trip through a Storage-like object", () => {
  const storage = fakeStorage();
  const state = appendEvent(emptyProgress(), {
    type: "exercise_completed",
    lessonId: "l0-board-01",
    exerciseId: "ex1",
    ts: 1,
  });
  saveProgress(storage, state);
  expect(loadProgress(storage)).toEqual(state);
});

it("loadProgress never throws even when storage access itself fails", () => {
  const storage: Storage = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
    key: () => null,
    length: 0,
  };
  expect(loadProgress(storage)).toEqual(emptyProgress());
});
