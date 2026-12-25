import { describe, expect, it } from "vitest";
import type { AsyncContentSource } from "../async-content-source";
import { createAsyncContentLoader } from "../async-loader";
import type { ContentSource } from "../content-source";
import { createContentLoader } from "../loader";
import type { Exercise, Lesson, Level } from "../types";

/**
 * One fixture, used to build BOTH a sync ContentSource and its
 * AsyncContentSource mirror (PR #42 review, Khoa note 4): loader.test.ts and
 * async-loader.test.ts each hand-write their own near-identical fixture, so
 * the two could silently drift apart. This runs the exact same data through
 * createContentLoader and createAsyncContentLoader and asserts they resolve
 * to the same result, so a future change to one loader's resolution logic
 * without the other shows up here.
 */
const FIXTURE: {
  levels: [string, Level][];
  lessons: [string, Lesson][];
  exercises: [string, Exercise][];
} = {
  levels: [["level-0", { id: "level-0", lessonIds: ["lesson-a"] }]],
  lessons: [
    [
      "lesson-a",
      {
        id: "lesson-a",
        levelId: "level-0",
        exerciseIds: ["ex1", "ex2"],
        test: { exerciseIds: ["t1"], blocking: false, hintsAllowed: false },
      },
    ],
  ],
  exercises: [
    ["ex1", { id: "ex1", type: "move" }],
    ["ex2", { id: "ex2", type: "move" }],
    ["t1", { id: "t1", type: "move" }],
  ],
};

function syncSource(): ContentSource {
  const levels = new Map(FIXTURE.levels);
  const lessons = new Map(FIXTURE.lessons);
  const exercises = new Map(FIXTURE.exercises);
  return {
    getLevel: (id) => levels.get(id),
    getLesson: (id) => lessons.get(id),
    getExercise: (id) => exercises.get(id),
  };
}

function asyncSource(): AsyncContentSource {
  const sync = syncSource();
  return {
    getLevel: async (id) => sync.getLevel(id),
    getLesson: async (id) => sync.getLesson(id),
    getExercise: async (id) => sync.getExercise(id),
  };
}

describe("createContentLoader / createAsyncContentLoader parity (PR #42 review, Khoa note 4)", () => {
  const syncLoader = createContentLoader(syncSource());
  const asyncLoader = createAsyncContentLoader(asyncSource());

  it("resolve the same lesson, including its test exercises", async () => {
    const fromSync = syncLoader.loadLesson("lesson-a");
    const fromAsync = await asyncLoader.loadLesson("lesson-a");
    expect(fromAsync).toEqual(fromSync);
  });

  it("resolve the same level", async () => {
    const fromSync = syncLoader.loadLevel("level-0");
    const fromAsync = await asyncLoader.loadLevel("level-0");
    expect(fromAsync).toEqual(fromSync);
  });

  it("resolve the same exercise", async () => {
    const fromSync = syncLoader.loadExercise("ex1");
    const fromAsync = await asyncLoader.loadExercise("ex1");
    expect(fromAsync).toEqual(fromSync);
  });

  it("report the same ContentNotFoundError shape (kind/id/messageKey) for a missing lesson", async () => {
    let syncError: unknown;
    try {
      syncLoader.loadLesson("nope");
    } catch (error) {
      syncError = error;
    }
    await expect(asyncLoader.loadLesson("nope")).rejects.toMatchObject({
      kind: (syncError as { kind: unknown }).kind,
      id: (syncError as { id: unknown }).id,
      messageKey: (syncError as { messageKey: unknown }).messageKey,
    });
  });
});
