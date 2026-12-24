import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BoardView } from "../board/BoardView";
import { EMPTY_FEN, isValidFen } from "../board/fen";
import type { DisplayExercise } from "../exercise/ExerciseBoard";
import { ExerciseScreen } from "../exercise/ExerciseScreen";
import { localize, type LocalizedText } from "../i18n/localize";
import {
  appendEvent,
  completedExerciseIds,
  isLessonTestCompleted,
  loadProgress,
  saveProgress,
  type ProgressEvent,
  type ProgressState,
} from "../progress/progressEvents";

export interface ExplanationTextBlock {
  type: "text";
  text: LocalizedText;
}
export interface ExplanationBoardBlock {
  type: "board";
  fen: string;
  boardMode?: string;
}
export type ExplanationBlock = ExplanationTextBlock | ExplanationBoardBlock;

type Phase = "explain" | "exercises" | "test" | "done";

// Khoa review (PR #41, df7e46c): completedExerciseIds().size doesn't account
// for order -- an out-of-order event (ex2 done, ex1 not) would resume past
// ex1. Resume at the first exercise whose id isn't in the completed set
// instead; an event for an id no longer in `exercises` just doesn't match
// anything, so it can't skew the result.
function firstIncompleteExerciseIndex(
  completedIds: Set<string>,
  exercises: DisplayExercise[],
): number {
  const index = exercises.findIndex(
    (exercise) => !completedIds.has(exercise.id),
  );
  return index === -1 ? exercises.length : index;
}

// C6/R-002/R-003, TDD §5: giải thích -> 6 bài tập (ExerciseScreen) -> kiểm
// tra cuối bài 3 câu (không chặn tiến độ, không gợi ý). Tiến độ khách được
// lưu dưới dạng sự kiện append-only trong localStorage, nên tải lại trang
// giữa chừng tiếp tục đúng chỗ đã dừng (AC1); bài kiểm tra sai cả 3 câu vẫn
// cho sang tiếp (AC3); localStorage hỏng không làm app crash (AC2,
// progressEvents.ts).
export function LessonFlow({
  lessonId,
  explanation,
  exercises,
  test,
  onLessonComplete,
  storage = typeof window === "undefined" ? undefined : window.localStorage,
}: {
  lessonId: string;
  explanation: ExplanationBlock[];
  exercises: DisplayExercise[];
  test?: { exercises: DisplayExercise[] };
  onLessonComplete?: () => void;
  storage?: Storage;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const progressRef = useRef<ProgressState>(
    storage ? loadProgress(storage) : { schemaVersion: 1, events: [] },
  );
  const completedIdsRef = useRef(
    completedExerciseIds(progressRef.current, lessonId),
  );
  const resumeIndexRef = useRef(
    firstIncompleteExerciseIndex(completedIdsRef.current, exercises),
  );
  const testDoneRef = useRef(
    isLessonTestCompleted(progressRef.current, lessonId),
  );

  const [phase, setPhase] = useState<Phase>(() => {
    // Any completed exercise at all (not just resumeIndexRef > 0) means the
    // explain screen has already been seen -- an out-of-order completion can
    // leave resumeIndexRef at 0 while progress still exists.
    const hasProgress = completedIdsRef.current.size > 0;
    if (resumeIndexRef.current < exercises.length) {
      return hasProgress ? "exercises" : "explain";
    }
    if (testDoneRef.current || !test) return "done";
    return "test";
  });

  function persist(event: ProgressEvent) {
    progressRef.current = appendEvent(progressRef.current, event);
    if (storage) saveProgress(storage, progressRef.current);
  }

  function handleExercisesComplete() {
    if (test) {
      setPhase("test");
    } else {
      setPhase("done");
      onLessonComplete?.();
    }
  }

  function handleTestComplete() {
    persist({ type: "lesson_test_completed", lessonId, ts: Date.now() });
    setPhase("done");
    onLessonComplete?.();
  }

  if (phase === "explain") {
    return (
      <div className="exercise-screen" data-testid="lesson-explain">
        {explanation.map((block, i) =>
          block.type === "text" ? (
            <p key={i}>{localize(block.text, lang)}</p>
          ) : (
            <BoardView
              key={i}
              fen={isValidFen(block.fen) ? block.fen : EMPTY_FEN}
              interactive={false}
            />
          ),
        )}
        <button
          type="button"
          className="exercise-screen__next"
          data-testid="lesson-start-button"
          onClick={() => setPhase("exercises")}
        >
          {t("lesson.start_button")}
        </button>
      </div>
    );
  }

  if (phase === "exercises") {
    return (
      <ExerciseScreen
        key="exercises"
        exercises={exercises}
        startIndex={resumeIndexRef.current}
        onExerciseCorrect={(exerciseId) =>
          persist({
            type: "exercise_completed",
            lessonId,
            exerciseId,
            ts: Date.now(),
          })
        }
        onComplete={handleExercisesComplete}
      />
    );
  }

  if (phase === "test" && test) {
    return (
      <ExerciseScreen
        key="test"
        exercises={test.exercises}
        nextMode="always"
        hintsEnabled={false}
        onExerciseCorrect={(exerciseId) =>
          persist({
            type: "lesson_test_answered",
            lessonId,
            exerciseId,
            correct: true,
            ts: Date.now(),
          })
        }
        onExerciseWrong={(exerciseId) =>
          persist({
            type: "lesson_test_answered",
            lessonId,
            exerciseId,
            correct: false,
            ts: Date.now(),
          })
        }
        onComplete={handleTestComplete}
      />
    );
  }

  return (
    <div className="exercise-screen" data-testid="lesson-done">
      <p>{t("lesson.done_message")}</p>
    </div>
  );
}
