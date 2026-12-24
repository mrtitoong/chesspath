import type { Exercise, Lesson, Level } from "./types";

// Browser counterpart to ContentSource (content-source.ts): a browser can't
// synchronously await a lazy import(), so each getter returns a Promise
// instead (PR #35 review, Khoa). Used by createAsyncContentLoader below;
// apps/web's createGlobContentSource() is the only implementation so far.
export interface AsyncContentSource {
  getLevel(id: string): Promise<Level | undefined>;
  getLesson(id: string): Promise<Lesson | undefined>;
  getExercise(id: string): Promise<Exercise | undefined>;
}
