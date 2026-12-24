import type { AsyncContentSource } from "./async-content-source";
import { ContentNotFoundError } from "./errors";
import type { Exercise, Level, ResolvedLesson } from "./types";

export interface AsyncContentLoader {
  loadLevel(id: string): Promise<Level>;
  loadLesson(id: string): Promise<ResolvedLesson>;
  loadExercise(id: string): Promise<Exercise>;
}

// Async counterpart to createContentLoader (loader.ts): the same resolve
// logic (lesson -> exercises, lesson.test -> test.exercises) and the same
// ContentNotFoundError, against an AsyncContentSource instead of a sync
// ContentSource. apps/web's createWebContentLoader wraps this instead of
// re-implementing resolution, so the two can't drift apart (PR #35 review,
// Khoa).
export function createAsyncContentLoader(
  source: AsyncContentSource,
): AsyncContentLoader {
  async function loadLevel(id: string): Promise<Level> {
    const level = await source.getLevel(id);
    if (!level) throw new ContentNotFoundError("level", id);
    return level;
  }

  async function loadExercise(id: string): Promise<Exercise> {
    const exercise = await source.getExercise(id);
    if (!exercise) throw new ContentNotFoundError("exercise", id);
    return exercise;
  }

  async function loadLesson(id: string): Promise<ResolvedLesson> {
    const lesson = await source.getLesson(id);
    if (!lesson) throw new ContentNotFoundError("lesson", id);

    const { test, ...rest } = lesson;
    const exercises = await Promise.all(lesson.exerciseIds.map(loadExercise));
    const resolved: ResolvedLesson = { ...rest, exercises };
    if (test) {
      resolved.test = {
        ...test,
        exercises: await Promise.all(test.exerciseIds.map(loadExercise)),
      };
    }
    return resolved;
  }

  return { loadLevel, loadLesson, loadExercise };
}
