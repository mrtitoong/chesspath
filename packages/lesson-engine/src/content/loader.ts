import type { ContentSource } from "./content-source";
import { ContentNotFoundError } from "./errors";
import type { Exercise, Level, ResolvedLesson } from "./types";

export interface ContentLoader {
  loadLevel(id: string): Level;
  loadLesson(id: string): ResolvedLesson;
  loadExercise(id: string): Exercise;
}

export function createContentLoader(source: ContentSource): ContentLoader {
  function loadLevel(id: string): Level {
    const level = source.getLevel(id);
    if (!level) throw new ContentNotFoundError("level", id);
    return level;
  }

  function loadExercise(id: string): Exercise {
    const exercise = source.getExercise(id);
    if (!exercise) throw new ContentNotFoundError("exercise", id);
    return exercise;
  }

  function loadLesson(id: string): ResolvedLesson {
    const lesson = source.getLesson(id);
    if (!lesson) throw new ContentNotFoundError("lesson", id);

    const { test, ...rest } = lesson;
    const exercises = lesson.exerciseIds.map(loadExercise);
    const resolved: ResolvedLesson = { ...rest, exercises };
    if (test) {
      resolved.test = {
        ...test,
        exercises: test.exerciseIds.map(loadExercise),
      };
    }
    return resolved;
  }

  return { loadLevel, loadLesson, loadExercise };
}
