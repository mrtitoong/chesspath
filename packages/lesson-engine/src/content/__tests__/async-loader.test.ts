import { describe, expect, it } from "vitest";
import type { AsyncContentSource } from "../async-content-source";
import { createAsyncContentLoader } from "../async-loader";
import type { Exercise, Lesson, Level } from "../types";

// Async mirror of loader.test.ts's fakeSource, against AsyncContentSource
// instead of ContentSource (same ids, same spirit: plumbing only).
function fakeAsyncSource(): AsyncContentSource {
  const levels = new Map<string, Level>([
    ["level-0", { id: "level-0", lessonIds: ["lesson-a"] }],
  ]);
  const lessons = new Map<string, Lesson>([
    [
      "lesson-a",
      {
        id: "lesson-a",
        levelId: "level-0",
        exerciseIds: ["ex1", "ex2", "ex3", "ex4", "ex5", "ex6"],
        test: {
          exerciseIds: ["t1", "t2"],
          blocking: false,
          hintsAllowed: false,
        },
      },
    ],
  ]);
  const exercises = new Map<string, Exercise>(
    ["ex1", "ex2", "ex3", "ex4", "ex5", "ex6", "t1", "t2"].map((id) => [
      id,
      { id, type: "move" },
    ]),
  );
  return {
    getLevel: async (id) => levels.get(id),
    getLesson: async (id) => lessons.get(id),
    getExercise: async (id) => exercises.get(id),
  };
}

describe("createAsyncContentLoader (R-003, PR #35 review)", () => {
  const loader = createAsyncContentLoader(fakeAsyncSource());

  it("resolves a lesson's exerciseIds into full exercise objects", async () => {
    const lesson = await loader.loadLesson("lesson-a");
    expect(lesson.exercises.map((e) => e.id)).toEqual([
      "ex1",
      "ex2",
      "ex3",
      "ex4",
      "ex5",
      "ex6",
    ]);
  });

  it("also resolves the lesson's test.exerciseIds", async () => {
    const lesson = await loader.loadLesson("lesson-a");
    expect(lesson.test?.exercises.map((e) => e.id)).toEqual(["t1", "t2"]);
  });

  it("resolves a level and an exercise by id", async () => {
    expect((await loader.loadLevel("level-0")).lessonIds).toEqual(["lesson-a"]);
    expect((await loader.loadExercise("ex1")).id).toBe("ex1");
  });

  it("rejects with ContentNotFoundError for a nonexistent lesson id", async () => {
    await expect(loader.loadLesson("nope")).rejects.toThrowError(
      expect.objectContaining({
        name: "ContentNotFoundError",
        kind: "lesson",
        id: "nope",
        messageKey: "content.error.lesson_not_found",
      }),
    );
  });

  it("rejects with ContentNotFoundError for a nonexistent level id", async () => {
    await expect(loader.loadLevel("nope")).rejects.toThrowError(
      expect.objectContaining({
        kind: "level",
        messageKey: "content.error.level_not_found",
      }),
    );
  });
});
