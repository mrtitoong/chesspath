import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ContentNotFoundError } from "../errors";
import { createRepoContentLoader } from "../../node";

// Read via node:fs rather than a static JSON import, so this test file (like
// the rest of this package) stays within its own tsconfig rootDir ("src").
const here = dirname(fileURLToPath(import.meta.url));
const viLocale = JSON.parse(
  readFileSync(
    join(
      here,
      "..",
      "..",
      "..",
      "..",
      "..",
      "locales",
      "vi",
      "translation.json",
    ),
    "utf-8",
  ),
) as { content?: { error?: Record<string, string> } };

// Against the real, authored content (C12, data/content) rather than a
// fixture, per the C3 AC: loadLesson("l0-king-03") must resolve 6 exercises.
describe("createRepoContentLoader against real data/content (R-002)", () => {
  const loader = createRepoContentLoader();

  it('loadLesson("l0-king-03") resolves all 6 exercises', () => {
    const lesson = loader.loadLesson("l0-king-03");
    expect(lesson.exercises).toHaveLength(6);
    expect(lesson.exercises.map((e) => e.id)).toEqual([
      "l0-king-03-ex1",
      "l0-king-03-ex2",
      "l0-king-03-ex3",
      "l0-king-03-ex4",
      "l0-king-03-ex5",
      "l0-king-03-ex6",
    ]);
  });

  it("also resolves the lesson's 3 held-out test exercises", () => {
    const lesson = loader.loadLesson("l0-king-03");
    expect(lesson.test?.exercises).toHaveLength(3);
  });

  it('loadLevel("level-0") resolves its lessonIds', () => {
    const level = loader.loadLevel("level-0");
    expect(level.lessonIds).toContain("l0-king-03");
  });

  it("throws ContentNotFound for a nonexistent lesson id, with a locale-backed message key", () => {
    expect(() => loader.loadLesson("nonexistent-lesson-id")).toThrowError(
      ContentNotFoundError,
    );
    try {
      loader.loadLesson("nonexistent-lesson-id");
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ContentNotFoundError);
      const notFound = err as ContentNotFoundError;
      expect(notFound.messageKey).toBe("content.error.lesson_not_found");
      // The UI reads the message from locales (AC), so the key must resolve
      // to a real string, not a typo that would render as the raw key.
      expect(viLocale.content?.error?.lesson_not_found).toBeTruthy();
    }
  });

  it("throws ContentNotFound for a nonexistent exercise id", () => {
    expect(() => loader.loadExercise("nonexistent-exercise-id")).toThrowError(
      expect.objectContaining({
        kind: "exercise",
        messageKey: "content.error.exercise_not_found",
      }),
    );
    expect(viLocale.content?.error?.exercise_not_found).toBeTruthy();
  });

  it("throws ContentNotFound for a nonexistent level id", () => {
    expect(() => loader.loadLevel("nonexistent-level-id")).toThrowError(
      expect.objectContaining({
        kind: "level",
        messageKey: "content.error.level_not_found",
      }),
    );
    expect(viLocale.content?.error?.level_not_found).toBeTruthy();
  });
});
