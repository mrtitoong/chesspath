import { createAsyncContentLoader } from "@chesspath/lesson-engine";
import type {
  AsyncContentLoader,
  AsyncContentSource,
  Exercise,
  Lesson,
  Level,
} from "@chesspath/lesson-engine";

// C5/R-003: browser-side ContentSource for lesson-engine's createAsyncContentLoader
// (packages/lesson-engine/src/content/async-loader.ts) - that function owns the
// lesson -> exercises / test.exercises resolve logic and the ContentNotFoundError,
// this module only supplies the three getters over a lazy import.meta.glob (PR #35
// review, Khoa: webContentLoader used to re-implement loader.ts's resolve logic by
// hand, which would drift from it over time).
//
// `import.meta.glob` registers one dynamic import() per matched file (lazy, not
// `eager: true`); apps/web/vite.config.ts's manualChunks groups every file under
// one data/content/level-N/ folder back into a single physical chunk, so touching
// any id in a level fetches that level once (TDD §4.1: "tải lười theo cấp").
//
// Lessons and exercises are globbed separately (not one shared `level-*/**/*.json`
// glob) so an id of the wrong kind - e.g. loadExercise() given a lesson's id -
// rejects with ContentNotFoundError instead of silently returning the wrong shape
// (PR #35 review, Khoa).
const levelLoaders = import.meta.glob<{ default: Level }>(
  "../../../../data/content/levels/level-*.json",
);
const lessonLoaders = import.meta.glob<{ default: Lesson }>(
  "../../../../data/content/level-*/lessons/*.json",
);
const exerciseLoaders = import.meta.glob<{ default: Exercise }>(
  "../../../../data/content/level-*/exercises/*.json",
);

function idFromPath(path: string): string {
  const fileName = path.slice(path.lastIndexOf("/") + 1);
  return fileName.slice(0, -".json".length);
}

// Built once per glob at module load, not re-scanned on every lookup (PR #35
// review, Khoa non-blocking item: 10 levels' worth of files would otherwise
// mean a linear scan per call).
function byId<T>(
  loaders: Record<string, () => Promise<{ default: T }>>,
): Map<string, () => Promise<{ default: T }>> {
  const map = new Map<string, () => Promise<{ default: T }>>();
  for (const path in loaders) {
    map.set(idFromPath(path), loaders[path]);
  }
  return map;
}

const levelLoaderById = byId(levelLoaders);
const lessonLoaderById = byId(lessonLoaders);
const exerciseLoaderById = byId(exerciseLoaders);

async function loadCached<T>(
  cache: Map<string, T>,
  loaderById: Map<string, () => Promise<{ default: T }>>,
  id: string,
): Promise<T | undefined> {
  const cached = cache.get(id);
  if (cached) return cached;
  const loader = loaderById.get(id);
  if (!loader) return undefined;
  const value = (await loader()).default;
  cache.set(id, value);
  return value;
}

// AsyncContentSource over the three glob maps above, with an in-memory cache
// per content kind so repeat lookups of the same id don't re-run the dynamic
// import.
export function createGlobContentSource(): AsyncContentSource {
  const levels = new Map<string, Level>();
  const lessons = new Map<string, Lesson>();
  const exercises = new Map<string, Exercise>();

  return {
    getLevel: (id) => loadCached(levels, levelLoaderById, id),
    getLesson: (id) => loadCached(lessons, lessonLoaderById, id),
    getExercise: (id) => loadCached(exercises, exerciseLoaderById, id),
  };
}

export type WebContentLoader = AsyncContentLoader;

export function createWebContentLoader(): WebContentLoader {
  return createAsyncContentLoader(createGlobContentSource());
}
