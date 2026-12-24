import type { Checkpoint } from "../content/types";

export interface CheckpointEligibility {
  allowed: boolean;
  missingLessonIds: string[];
}

/**
 * Whether the learner may start this checkpoint test (GWT-FP-03/04, R-004):
 * every lesson in checkpoint.afterLessonIds must already be complete.
 * `completedLessonIds` comes from the caller's own progress source (e.g.
 * apps/web's guest progress event log, #40) -- this package never reads
 * progress storage itself, only compares the ids it is given.
 */
export function checkCheckpointEligibility(
  checkpoint: Checkpoint,
  completedLessonIds: ReadonlySet<string> | readonly string[],
): CheckpointEligibility {
  const completed =
    completedLessonIds instanceof Set
      ? completedLessonIds
      : new Set(completedLessonIds);
  const missingLessonIds = checkpoint.afterLessonIds.filter(
    (lessonId) => !completed.has(lessonId),
  );
  return { allowed: missingLessonIds.length === 0, missingLessonIds };
}
