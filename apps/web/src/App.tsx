import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ContentNotFoundError,
  type ResolvedLesson,
} from "@chesspath/lesson-engine";
import type { DisplayExercise } from "./exercise/ExerciseBoard";
import { LessonFlow, type ExplanationBlock } from "./lesson/LessonFlow";
import { createWebContentLoader } from "./content/webContentLoader";

const LESSON_ID = "l0-board-01";

export default function App() {
  const { t } = useTranslation();
  const [lesson, setLesson] = useState<ResolvedLesson | null>(null);
  const [error, setError] = useState<ContentNotFoundError | null>(null);

  useEffect(() => {
    createWebContentLoader()
      .loadLesson(LESSON_ID)
      .then(setLesson)
      .catch((e: unknown) => {
        if (e instanceof ContentNotFoundError) setError(e);
        else throw e;
      });
  }, []);

  if (error) {
    return (
      <div id="app">
        <p data-testid="lesson-load-error">{t(error.messageKey)}</p>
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
