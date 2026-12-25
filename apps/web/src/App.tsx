import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResolvedLesson } from "@chesspath/lesson-engine";
import type { DisplayExercise } from "./exercise/ExerciseBoard";
import { LessonFlow, type ExplanationBlock } from "./lesson/LessonFlow";
import { createWebContentLoader } from "./content/webContentLoader";

const LESSON_ID = "l0-board-01";

export default function App() {
  const { t } = useTranslation();
  const [lesson, setLesson] = useState<ResolvedLesson | null>(null);
  const [failed, setFailed] = useState(false);

  // Khoa review (PR #41, df7e46c): any load failure (not just
  // ContentNotFoundError -- e.g. a broken dynamic-import chunk) must show a
  // retry affordance instead of crashing the app.
  const load = useCallback(() => {
    setFailed(false);
    createWebContentLoader()
      .loadLesson(LESSON_ID)
      .then(setLesson)
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (failed) {
    return (
      <div id="app">
        <p data-testid="lesson-load-error">{t("lesson.load_failed")}</p>
        <button type="button" data-testid="lesson-load-retry" onClick={load}>
          {t("lesson.retry_button")}
        </button>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div id="app">
        <p data-testid="lesson-loading">{t("lesson.loading")}</p>
      </div>
    );
  }

  return (
    <div id="app">
      <LessonFlow
        // TODO(PR riêng, việc 2 brief C6): bỏ cast khi ResolvedLesson.id
        // được khai tường minh (packages/lesson-engine/src/content/types.ts)
        lessonId={lesson.id as string}
        explanation={lesson.explanation as ExplanationBlock[]}
        exercises={lesson.exercises as DisplayExercise[]}
        test={
          lesson.test && {
            exercises: lesson.test.exercises as DisplayExercise[],
          }
        }
      />
    </div>
  );
}
