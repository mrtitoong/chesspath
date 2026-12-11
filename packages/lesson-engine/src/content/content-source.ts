import type { Exercise, Lesson, Level } from "./types";

// Separates "where content comes from" (filesystem today, a bundled CDN
// manifest later per TDD §4.1) from the resolution logic in loader.ts, so
// the resolver can be unit-tested without touching node:fs.
export interface ContentSource {
  getLevel(id: string): Level | undefined;
  getLesson(id: string): Lesson | undefined;
  getExercise(id: string): Exercise | undefined;
}
