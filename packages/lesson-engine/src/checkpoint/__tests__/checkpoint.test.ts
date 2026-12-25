import { describe, expect, it } from "vitest";
import { createRepoContentLoader } from "../../node";
import {
  checkCheckpointEligibility,
  gradeCheckpoint,
  type CheckpointAnswer,
} from "../index";

const level0 = createRepoContentLoader().loadLevel("level-0");
const checkpoint = level0.checkpoints?.[0];
if (!checkpoint) {
  throw new Error(
    "level-0 has no checkpoints in data/content/levels/level-0.json -- card C10a needs this authored first",
  );
}

/** First `correctCount` of checkpoint.exerciseIds answered correctly, the rest wrong. */
function answersWith(correctCount: number): CheckpointAnswer[] {
  return checkpoint!.exerciseIds.map((exerciseId, index) => ({
    exerciseId,
    correct: index < correctCount,
  }));
}

describe("gradeCheckpoint against level-0's real checkpoint (GWT-FP-03/04, R-004)", () => {
  it("has the 10-exercise / 80% fixture this test suite assumes", () => {
    expect(checkpoint!.exerciseIds).toHaveLength(10);
    expect(checkpoint!.passPercent).toBe(80);
  });

  it("does not pass at 7/10 correct (below 80%)", () => {
    const result = gradeCheckpoint(checkpoint!, answersWith(7));
    expect(result).toEqual({
      correct: 7,
      total: 10,
      wrongIds: checkpoint!.exerciseIds.slice(7),
      passed: false,
    });
  });

  it("passes at 8/10 correct (exactly the 80% threshold)", () => {
    const result = gradeCheckpoint(checkpoint!, answersWith(8));
    expect(result).toEqual({
      correct: 8,
      total: 10,
      wrongIds: checkpoint!.exerciseIds.slice(8),
      passed: true,
    });
  });

  it("reads passPercent from the checkpoint data, not a hard-coded 80: 8/10 no longer passes once passPercent is 100", () => {
    const stricterCheckpoint = { ...checkpoint!, passPercent: 100 };
    const result = gradeCheckpoint(stricterCheckpoint, answersWith(8));
    expect(result.passed).toBe(false);
  });

  it("counts an exercise with no matching answer as wrong, not as skipped", () => {
    const result = gradeCheckpoint(checkpoint!, answersWith(10).slice(0, 9));
    expect(result.correct).toBe(9);
    expect(result.wrongIds).toEqual([checkpoint!.exerciseIds[9]]);
    expect(result.passed).toBe(true);
  });

  it("counts a retried exercise by its FIRST answer: wrong then correct still counts as wrong (GDD core-loop.md §4.2)", () => {
    const retriedId = checkpoint!.exerciseIds[0];
    const answers: CheckpointAnswer[] = [
      { exerciseId: retriedId, correct: false },
      { exerciseId: retriedId, correct: true },
      ...checkpoint!.exerciseIds.slice(1).map((exerciseId) => ({
        exerciseId,
        correct: true,
      })),
    ];
    const result = gradeCheckpoint(checkpoint!, answers);
    expect(result.correct).toBe(9);
    expect(result.wrongIds).toEqual([retriedId]);
    expect(result.passed).toBe(true);
  });
});

describe("gradeCheckpoint passPercent boundary, integer comparison (PR #42 review, Khoa note 1)", () => {
  it("passPercent=70, total=10: 7/10 passes (700 >= 700), 6/10 does not (600 < 700)", () => {
    const seventyPercentCheckpoint = { ...checkpoint!, passPercent: 70 };
    expect(
      gradeCheckpoint(seventyPercentCheckpoint, answersWith(7)).passed,
    ).toBe(true);
    expect(
      gradeCheckpoint(seventyPercentCheckpoint, answersWith(6)).passed,
    ).toBe(false);
  });

  it("passPercent=70, total=3: 3/3 passes (300 >= 210), 2/3 does not (200 < 210)", () => {
    const threeExerciseCheckpoint = {
      ...checkpoint!,
      exerciseIds: checkpoint!.exerciseIds.slice(0, 3),
      passPercent: 70,
    };
    expect(
      gradeCheckpoint(threeExerciseCheckpoint, answersWith(3)).passed,
    ).toBe(true);
    expect(
      gradeCheckpoint(threeExerciseCheckpoint, answersWith(2)).passed,
    ).toBe(false);
  });

  it("passPercent=58, total=50: 29/50 passes exactly at the threshold (2900 >= 2900); a float (correct/total)*100 comparison wrongly fails here (57.99999999999999 < 58) due to rounding (PR #47 review, Khoa)", () => {
    const exerciseIds = Array.from(
      { length: 50 },
      (_, index) => `synthetic-ex-${index}`,
    );
    const fiftyExerciseCheckpoint = {
      ...checkpoint!,
      exerciseIds,
      passPercent: 58,
    };
    const answers: CheckpointAnswer[] = exerciseIds.map(
      (exerciseId, index) => ({
        exerciseId,
        correct: index < 29,
      }),
    );
    expect(gradeCheckpoint(fiftyExerciseCheckpoint, answers).passed).toBe(true);
  });
});

describe("checkCheckpointEligibility against level-0's real checkpoint (GWT-FP-03/04, R-004)", () => {
  it("allows the checkpoint once every afterLessonIds lesson is complete", () => {
    const result = checkCheckpointEligibility(
      checkpoint!,
      new Set(checkpoint!.afterLessonIds),
    );
    expect(result).toEqual({ allowed: true, missingLessonIds: [] });
  });

  it("blocks the checkpoint and lists every unfinished lesson when none are done yet", () => {
    const result = checkCheckpointEligibility(checkpoint!, new Set());
    expect(result).toEqual({
      allowed: false,
      missingLessonIds: checkpoint!.afterLessonIds,
    });
  });

  it("lists only the still-missing lessons when some are already complete", () => {
    const [first, ...rest] = checkpoint!.afterLessonIds;
    const result = checkCheckpointEligibility(checkpoint!, new Set([first]));
    expect(result).toEqual({ allowed: false, missingLessonIds: rest });
  });

  it("also accepts a plain array of completed lesson ids, not just a Set", () => {
    const result = checkCheckpointEligibility(
      checkpoint!,
      checkpoint!.afterLessonIds,
    );
    expect(result).toEqual({ allowed: true, missingLessonIds: [] });
  });
});
