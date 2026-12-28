import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  checkCheckpointEligibility,
  gradeCheckpoint,
  type Checkpoint,
  type CheckpointAnswer,
  type CheckpointGradeResult,
} from "@chesspath/lesson-engine";
import type { DisplayExercise } from "../exercise/ExerciseBoard";
import { ExerciseScreen } from "../exercise/ExerciseScreen";

type Phase = "ineligible" | "test" | "result";

// C10/R-004, GWT-FP-03/04: bài kiểm tra rút gọn cấp độ, dùng lại
// level.checkpoints[]. Chấm điểm và xét điều kiện vào bài đều gọi thẳng
// gradeCheckpoint/checkCheckpointEligibility của lesson-engine (#42), không
// viết lại logic ngưỡng ở đây. Làm lại không giới hạn -- không có storage
// riêng cho checkpoint, mỗi lần "Làm lại" chỉ reset state trong bộ nhớ.
export function CheckpointScreen({
  checkpoint,
  exercises,
  completedLessonIds,
  lessonTitles = {},
  exercisePrompts = {},
  onExit,
  onPracticeMatch,
}: {
  checkpoint: Checkpoint;
  exercises: DisplayExercise[];
  completedLessonIds: ReadonlySet<string> | readonly string[];
  // Khoa review (PR #44): learners should see the real lesson title /
  // exercise prompt, not the raw content id -- resolved by the caller
  // (App.tsx owns locale), since this component has no locale of its own
  // to pick a language from.
  lessonTitles?: Record<string, string>;
  exercisePrompts?: Record<string, string>;
  onExit?: () => void;
  onPracticeMatch?: () => void;
}) {
  const { t } = useTranslation();
  const eligibility = checkCheckpointEligibility(
    checkpoint,
    completedLessonIds,
  );
  const answersRef = useRef<CheckpointAnswer[]>([]);
  const [phase, setPhase] = useState<Phase>(
    eligibility.allowed ? "test" : "ineligible",
  );
  const [result, setResult] = useState<CheckpointGradeResult | null>(null);

  function recordAnswer(exerciseId: string, correct: boolean) {
    answersRef.current.push({ exerciseId, correct });
  }

  function handleComplete() {
    setResult(gradeCheckpoint(checkpoint, answersRef.current));
    setPhase("result");
  }

  function handleRetry() {
    answersRef.current = [];
    setResult(null);
    setPhase("test");
  }

  if (phase === "ineligible") {
    return (
      <div className="exercise-screen" data-testid="checkpoint-ineligible">
        <p>{t("checkpoint.ineligible_message")}</p>
        <ul data-testid="checkpoint-missing-lessons">
          {eligibility.missingLessonIds.map((lessonId) => (
            <li key={lessonId}>{lessonTitles[lessonId] ?? lessonId}</li>
          ))}
        </ul>
        {onExit && (
          <button
            type="button"
            data-testid="checkpoint-back-to-roadmap"
            onClick={onExit}
          >
            {t("result.button.back_to_roadmap")}
          </button>
        )}
      </div>
    );
  }

  if (phase === "test") {
    return (
      <div>
        {/* Lan, GDD core-loop §4.2: retrying a question is allowed for
            learning, but gradeCheckpoint (lesson-engine) scores the first
            answer per exercise, so the learner must be told up front. */}
        <p data-testid="checkpoint-first-attempt-notice">
          {t("checkpoint.first_attempt_notice")}
        </p>
        <ExerciseScreen
          key="checkpoint-test"
          exercises={exercises}
          nextMode="always"
          // GWT-FP-03/04, R-004: the checkpoint test never offers hints,
          // regardless of checkpoint.hintsAllowed (same hard rule as the
          // lesson test phase in LessonFlow.tsx).
          hintsEnabled={false}
          onExerciseCorrect={(exerciseId) => recordAnswer(exerciseId, true)}
          onExerciseWrong={(exerciseId) => recordAnswer(exerciseId, false)}
          onComplete={handleComplete}
        />
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="exercise-screen" data-testid="checkpoint-result">
      <p data-testid="checkpoint-score">
        {t("checkpoint.score", {
          correct: result.correct,
          total: result.total,
        })}
      </p>
      {result.passed ? (
        <>
          <p data-testid="checkpoint-pass-message">
            {t("checkpoint.pass_message")}
          </p>
          {onPracticeMatch && (
            <button
              type="button"
              className="exercise-screen__next"
              data-testid="checkpoint-practice-button"
              onClick={onPracticeMatch}
            >
              {t("checkpoint.practice_button")}
            </button>
          )}
        </>
      ) : (
        <>
          <p data-testid="checkpoint-fail-message">
            {t("checkpoint.fail_message")}
          </p>
          <ul data-testid="checkpoint-wrong-list">
            {result.wrongIds.map((exerciseId) => (
              <li key={exerciseId}>
                {exercisePrompts[exerciseId] ?? exerciseId}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="exercise-screen__next"
            data-testid="checkpoint-retry-button"
            onClick={handleRetry}
          >
            {t("checkpoint.retry_button")}
          </button>
        </>
      )}
    </div>
  );
}
