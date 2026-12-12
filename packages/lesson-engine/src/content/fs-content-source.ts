import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { ContentSource } from "./content-source";
import type { Exercise, Lesson, Level } from "./types";

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readJsonFilesById<T extends { id: string }>(
  dir: string,
): Map<string, T> {
  const byId = new Map<string, T>();
  if (!isDirectory(dir)) return byId;
  for (const entry of readdirSync(dir)) {
    if (!entry.endsWith(".json")) continue;
    const content = JSON.parse(readFileSync(join(dir, entry), "utf-8")) as T;
    byId.set(content.id, content);
  }
  return byId;
}

// Indexes data/content/levels/*.json plus every data/content/level-*/{lessons,exercises}/*.json
// by each file's own `id` field (ids are globally unique across levels).
// `contentRoot` is the absolute path to a `data/content` directory.
export function createFsContentSource(contentRoot: string): ContentSource {
  const levels = readJsonFilesById<Level>(join(contentRoot, "levels"));
  const lessons = new Map<string, Lesson>();
  const exercises = new Map<string, Exercise>();

  for (const entry of readdirSync(contentRoot)) {
    if (entry === "levels") continue;
    const levelDir = join(contentRoot, entry);
    if (!isDirectory(levelDir)) continue;
    for (const [id, lesson] of readJsonFilesById<Lesson>(
      join(levelDir, "lessons"),
    )) {
      lessons.set(id, lesson);
    }
    for (const [id, exercise] of readJsonFilesById<Exercise>(
      join(levelDir, "exercises"),
    )) {
      exercises.set(id, exercise);
    }
  }

  return {
    getLevel: (id) => levels.get(id),
    getLesson: (id) => lessons.get(id),
    getExercise: (id) => exercises.get(id),
  };
}
