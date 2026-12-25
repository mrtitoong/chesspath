// R-002/R-003, TDD §5: guest progress is an append-only event log kept in
// localStorage (no account yet, nothing to sync to a server). Corrupt JSON
// or a malformed individual event must never crash the app -- drop just the
// bad part and keep whatever is still valid.
export const PROGRESS_SCHEMA_VERSION = 1;
export const PROGRESS_STORAGE_KEY = "progress_events";

export interface ExerciseCompletedEvent {
  type: "exercise_completed";
  lessonId: string;
  exerciseId: string;
  ts: number;
}

export interface LessonTestAnsweredEvent {
  type: "lesson_test_answered";
  lessonId: string;
  exerciseId: string;
  correct: boolean;
  ts: number;
}

export interface LessonTestCompletedEvent {
  type: "lesson_test_completed";
  lessonId: string;
  ts: number;
}

export type ProgressEvent =
  ExerciseCompletedEvent | LessonTestAnsweredEvent | LessonTestCompletedEvent;

export interface ProgressState {
  schemaVersion: number;
  events: ProgressEvent[];
}

export function emptyProgress(): ProgressState {
  return { schemaVersion: PROGRESS_SCHEMA_VERSION, events: [] };
}

function isProgressEvent(value: unknown): value is ProgressEvent {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.ts !== "number" || typeof v.lessonId !== "string") return false;
  switch (v.type) {
    case "exercise_completed":
      return typeof v.exerciseId === "string";
    case "lesson_test_answered":
      return typeof v.exerciseId === "string" && typeof v.correct === "boolean";
    case "lesson_test_completed":
      return true;
    default:
      return false;
  }
}

export function parseProgress(raw: string | null): ProgressState {
  if (!raw) return emptyProgress();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.error(`${PROGRESS_STORAGE_KEY}: invalid JSON, resetting progress.`);
    return emptyProgress();
  }
  const events = (parsed as { events?: unknown })?.events;
  if (typeof parsed !== "object" || parsed === null || !Array.isArray(events)) {
    console.error(
      `${PROGRESS_STORAGE_KEY}: malformed shape, resetting progress.`,
    );
    return emptyProgress();
  }
  const validEvents = events.filter((event) => {
    const ok = isProgressEvent(event);
    if (!ok) {
      console.error(`${PROGRESS_STORAGE_KEY}: dropping invalid event`, event);
    }
    return ok;
  }) as ProgressEvent[];
  return { schemaVersion: PROGRESS_SCHEMA_VERSION, events: validEvents };
}

export function loadProgress(storage: Storage): ProgressState {
  try {
    return parseProgress(storage.getItem(PROGRESS_STORAGE_KEY));
  } catch {
    console.error(
      `${PROGRESS_STORAGE_KEY}: failed to read, resetting progress.`,
    );
    return emptyProgress();
  }
}

export function appendEvent(
  state: ProgressState,
  event: ProgressEvent,
): ProgressState {
  return { ...state, events: [...state.events, event] };
}

export function saveProgress(storage: Storage, state: ProgressState): void {
  try {
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    console.error(`${PROGRESS_STORAGE_KEY}: failed to save progress.`);
  }
}

export function completedExerciseIds(
  state: ProgressState,
  lessonId: string,
): Set<string> {
  const ids = new Set<string>();
  for (const event of state.events) {
    if (event.type === "exercise_completed" && event.lessonId === lessonId) {
      ids.add(event.exerciseId);
    }
  }
  return ids;
}

export function isLessonTestCompleted(
  state: ProgressState,
  lessonId: string,
): boolean {
  return state.events.some(
    (event) =>
      event.type === "lesson_test_completed" && event.lessonId === lessonId,
  );
}

// C10/R-004: a checkpoint's afterLessonIds eligibility check needs to know
// whether a whole lesson is done, not just individual exercises -- every one
// of its exerciseIds must be completed, and its test (if it has one) too.
export function isLessonCompleted(
  state: ProgressState,
  lessonId: string,
  exerciseIds: string[],
  hasTest: boolean,
): boolean {
  const completedIds = completedExerciseIds(state, lessonId);
  const allExercisesDone = exerciseIds.every((id) => completedIds.has(id));
  return (
    allExercisesDone && (!hasTest || isLessonTestCompleted(state, lessonId))
  );
}
