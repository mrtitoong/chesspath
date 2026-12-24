// Content shapes mirror data/schemas/*.schema.json (validated separately by
// tools/check_schemas.py). Kept structural/loose here rather than a full
// field-by-field mirror, since exercise shape varies by `type` (move,
// click_square, true_false, place) and this package only needs to resolve
// ids, not interpret exercise semantics.

// data/schemas/level.schema.json's `checkpoints[]` (GWT-FP-03/04, R-004).
export interface Checkpoint {
  id: string;
  afterLessonIds: string[];
  exerciseIds: string[];
  passPercent: number;
  hintsAllowed?: boolean;
  onPass: "unlock-next-level" | "show-message";
  [key: string]: unknown;
}

export interface Level {
  id: string;
  lessonIds: string[];
  checkpoints?: Checkpoint[];
  [key: string]: unknown;
}

export interface LessonTest {
  exerciseIds: string[];
  blocking: boolean;
  hintsAllowed: boolean;
  [key: string]: unknown;
}

export interface Lesson {
  id: string;
  levelId: string;
  exerciseIds: string[];
  test?: LessonTest;
  [key: string]: unknown;
}

export interface Exercise {
  id: string;
  type: string;
  [key: string]: unknown;
}

// Khoa review (PR #41 follow-up, việc 2): `Omit<T, K>` on a type whose only
// other properties come alongside a `[key: string]: unknown` index signature
// widens `keyof T` to plain `string`, so `Pick`/`Omit`'s mapped-type
// machinery loses every named property's specific type -- `id`/`levelId`
// below silently became `unknown`. Explicit fields (plus the index
// signature, so other passthrough content fields like `explanation` still
// resolve) keep their own declared type when accessed by name.
export interface ResolvedLessonTest {
  blocking: boolean;
  hintsAllowed: boolean;
  exerciseIds: string[];
  exercises: Exercise[];
  [key: string]: unknown;
}

export interface ResolvedLesson {
  id: string;
  levelId: string;
  exerciseIds: string[];
  exercises: Exercise[];
  test?: ResolvedLessonTest;
  [key: string]: unknown;
}
