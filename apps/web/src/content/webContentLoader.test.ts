import { describe, expect, it } from "vitest";
import { ContentNotFoundError } from "@chesspath/lesson-engine";
import { createWebContentLoader } from "./webContentLoader";

// Exercises the real data/content/level-0 files (same fixtures the fs-based
// ContentLoader in packages/lesson-engine/src/__tests__/*.test.ts uses), so
// this is genuine coverage of the production content, not a mock tree.
describe("createWebContentLoader (C5/R-003)", () => {
  it("loads a level by id", async () => {
    const loader = createWebContentLoader();
    const level = await loader.loadLevel("level-0");
    expect(level.id).toBe("level-0");
    expect(level.lessonIds).toContain("l0-board-01");
  });

  it("loads a lesson with its exercises resolved", async () => {
    const loader = createWebContentLoader();
    const lesson = await loader.loadLesson("l0-board-01");
    expect(lesson.id).toBe("l0-board-01");
    expect(lesson.exercises.length).toBeGreaterThan(0);
    expect(lesson.exercises[0].id).toBe(lesson.exerciseIds[0]);
  });

  it("resolves a lesson's test block exercises too", async () => {
    const loader = createWebContentLoader();
    const lesson = await loader.loadLesson("l0-board-01");
    expect(lesson.test?.exercises.length).toBeGreaterThan(0);
  });

  it("loads a single exercise by id", async () => {
    const loader = createWebContentLoader();
    const exercise = await loader.loadExercise("l0-board-01-ex1");
    expect(exercise.id).toBe("l0-board-01-ex1");
  });

  it("caches a level so a second load returns the same object", async () => {
    const loader = createWebContentLoader();
    const first = await loader.loadLevel("level-0");
    const second = await loader.loadLevel("level-0");
    expect(second).toBe(first);
  });

  it("rejects with ContentNotFoundError (content.error.level_not_found) for an unknown level", async () => {
    const loader = createWebContentLoader();
    await expect(loader.loadLevel("level-404")).rejects.toMatchObject({
      name: "ContentNotFoundError",
      kind: "level",
      messageKey: "content.error.level_not_found",
    });
  });

  it("rejects with ContentNotFoundError (content.error.lesson_not_found) for an unknown lesson", async () => {
    const loader = createWebContentLoader();
    const error = await loader.loadLesson("no-such-lesson").catch((e) => e);
    expect(error).toBeInstanceOf(ContentNotFoundError);
    expect(error.messageKey).toBe("content.error.lesson_not_found");
  });

  it("rejects with ContentNotFoundError (content.error.exercise_not_found) for an unknown exercise", async () => {
    const loader = createWebContentLoader();
    await expect(loader.loadExercise("no-such-exercise")).rejects.toMatchObject(
      {
        kind: "exercise",
        messageKey: "content.error.exercise_not_found",
      },
    );
  });

  // PR #35 review (Khoa): lessons and exercises are globbed separately now,
  // so an id of the wrong kind must reject instead of silently returning the
  // wrong shape (loadLesson used to accept an exercise id and vice versa).
  it("rejects loadExercise() given a lesson id", async () => {
    const loader = createWebContentLoader();
    await expect(loader.loadExercise("l0-board-01")).rejects.toMatchObject({
      kind: "exercise",
      id: "l0-board-01",
    });
  });

  it("rejects loadLesson() given an exercise id", async () => {
    const loader = createWebContentLoader();
    await expect(loader.loadLesson("l0-board-01-ex1")).rejects.toMatchObject({
      kind: "lesson",
      id: "l0-board-01-ex1",
    });
  });
});
