import { describe, expect, it } from "vitest";
import type { ContentSource } from "../content-source";
import { createContentLoader } from "../loader";
import type { Exercise, Lesson, Level } from "../types";

// Pure unit tests against a synthetic in-memory ContentSource (no node:fs),
// so the resolver's logic is proven independently of the real, authored
// content tree (data/content, C12). Ids below are plumbing-only, not game
// content -- same spirit as tools/license-check.test.mjs's synthetic fixtures.
function fakeSource(): ContentSource {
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
    getLevel: (id) => levels.get(id),
    getLesson: (id) => lessons.get(id),
    getExercise: (id) => exercises.get(id),
  };
}

describe("createContentLoader (R-002)", () => {
  const loader = createContentLoader(fakeSource());

  it("resolves a lesson's exerciseIds into full exercise objects", () => {
    const lesson = loader.loadLesson("lesson-a");
    expect(lesson.exercises).toHaveLength(6);
    expect(lesson.exercises.map((e) => e.id)).toEqual([
      "ex1",
      "ex2",
      "ex3",
      "ex4",
      "ex5",
      "ex6",
    ]);
  });

  it("also resolves the lesson's test.exerciseIds", () => {
    const lesson = loader.loadLesson("lesson-a");
    expect(lesson.test?.exercises.map((e) => e.id)).toEqual(["t1", "t2"]);
  });

  it("resolves a level by id", () => {
    expect(loader.loadLevel("level-0").lessonIds).toEqual(["lesson-a"]);
  });

  it("resolves an exercise by id", () => {
    expect(loader.loadExercise("ex1").id).toBe("ex1");
  });

  it("throws a ContentNotFoundError for a nonexistent lesson id", () => {
    expect(() => loader.loadLesson("nope")).toThrowError(
      expect.objectContaining({
        name: "ContentNotFoundError",
        kind: "lesson",
        id: "nope",
        messageKey: "content.error.lesson_not_found",
      }),
    );
  });

  it("throws a ContentNotFoundError for a nonexistent level id", () => {
    expect(() => loader.loadLevel("nope")).toThrowError(
      expect.objectContaining({
        kind: "level",
        messageKey: "content.error.level_not_found",
      }),
    );
  });

  it("throws a ContentNotFoundError for a nonexistent exercise id referenced by a lesson", () => {
    const source: ContentSource = {
      getLevel: () => undefined,
      getLesson: () => ({
        id: "l",
        levelId: "level-0",
        exerciseIds: ["missing-ex"],
      }),
      getExercise: () => undefined,
    };
    const brokenLoader = createContentLoader(source);
    expect(() => brokenLoader.loadLesson("l")).toThrowError(
      expect.objectContaining({ kind: "exercise", id: "missing-ex" }),
    );
  });
});
