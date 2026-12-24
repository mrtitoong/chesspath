import { ContentNotFoundError } from "@chesspath/lesson-engine";
import type {
  Exercise,
  Lesson,
  Level,
  ResolvedLesson,
} from "@chesspath/lesson-engine";

// C5/R-003: browser-side counterpart to lesson-engine's node ContentLoader
// (packages/lesson-engine/src/node.ts). Same loadLevel/loadLesson/loadExercise
// names and the same ContentNotFoundError (content.error.*_not_found, TDD
// §10), but async: a browser can't synchronously await a lazy import()
// the way ContentSource's interface assumes, so this does not implement
// lesson-engine's `ContentSource`/`ContentLoader` types directly.
//
// `import.meta.glob` registers one dynamic import() per matched file (lazy,
// not `eager: true`); apps/web/vite.config.ts's manualChunks groups every
// file under one data/content/level-N/ folder back into a single physical
// chunk, so touching any id in a level fetches that level once (TDD §4.1:
// "tải lười theo cấp").
const levelManifestLoaders = import.meta.glob<{ default: Level }>(
  "../../../../data/content/levels/level-*.json",
);
const levelFolderLoaders = import.meta.glob<{ default: Lesson | Exercise }>(
  "../../../../data/content/level-*/**/*.json",
);

function idFromPath(path: string): string {
  const fileName = path.slice(path.lastIndexOf("/") + 1);
  return fileName.slice(0, -".json".length);
}

function findLoader<T>(
  loaders: Record<string, () => Promise<{ default: T }>>,
  id: string,
): (() => Promise<{ default: T }>) | undefined {
  for (const path in loaders) {
    if (idFromPath(path) === id) return loaders[path];
  }
  return undefined;
}

export interface WebContentLoader {
  loadLevel(id: string): Promise<Level>;
  loadLesson(id: string): Promise<ResolvedLesson>;
  loadExercise(id: string): Promise<Exercise>;
}

export function createWebContentLoader(): WebContentLoader {
  const levels = new Map<string, Level>();
  const lessons = new Map<string, Lesson>();
  const exercises = new Map<string, Exercise>();

  async function loadLevel(id: string): Promise<Level> {
    const cached = levels.get(id);
    if (cached) return cached;
    const loader = findLoader(levelManifestLoaders, id);
    if (!loader) throw new ContentNotFoundError("level", id);
    const level = (await loader()).default;
    levels.set(id, level);
    return level;
  }

  async function loadExercise(id: string): Promise<Exercise> {
    const cached = exercises.get(id);
    if (cached) return cached;
    const loader = findLoader<Lesson | Exercise>(levelFolderLoaders, id);
    if (!loader) throw new ContentNotFoundError("exercise", id);
    const exercise = (await loader()).default as Exercise;
    exercises.set(id, exercise);
    return exercise;
  }

  async function loadLesson(id: string): Promise<ResolvedLesson> {
    let lesson = lessons.get(id);
    if (!lesson) {
      const loader = findLoader<Lesson | Exercise>(levelFolderLoaders, id);
      if (!loader) throw new ContentNotFoundError("lesson", id);
      lesson = (await loader()).default as Lesson;
      lessons.set(id, lesson);
    }

    const { test, ...rest } = lesson;
    const resolved: ResolvedLesson = {
      ...rest,
      exercises: await Promise.all(lesson.exerciseIds.map(loadExercise)),
    };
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
