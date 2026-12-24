import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ExerciseBoard, type DisplayExercise } from "./ExerciseBoard";
import "./exercise.css";

// first-playable.md §5.2: adds the lesson-level chrome around ExerciseBoard
// -- progress 1..N and the "Tiếp" button, which only lights up once the
// current exercise is answered correctly (C5, R-003/R-054).
export function ExerciseScreen({
  exercises,
  onComplete,
}: {
  exercises: DisplayExercise[];
  onComplete?: () => void;
}) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const exercise = exercises[index];
  const isLast = index === exercises.length - 1;

  if (!exercise) {
    return (
      <div className="exercise-screen">
        <p data-testid="exercise-empty-state">{t("exercise.empty_state")}</p>
      </div>
    );
  }

  function handleNext() {
    if (isLast) {
      onComplete?.();
      return;
    }
    setAnswered(false);
    setIndex((i) => i + 1);
  }

  return (
    <div className="exercise-screen">
      <div
        className="exercise-screen__progress"
        data-testid="exercise-progress"
      >
        {exercises.map((e, i) => (
          <span
            key={e.id}
            className={
              "exercise-screen__dot" +
              (i === index
                ? " exercise-screen__dot--current"
                : i < index
                  ? " exercise-screen__dot--done"
                  : "")
            }
          />
        ))}
        <span className="exercise-screen__progress-label">
          {t("exercise.progress_label", {
            current: index + 1,
            total: exercises.length,
          })}
        </span>
      </div>
      <ExerciseBoard
        key={exercise.id}
        exercise={exercise}
        onCorrect={() => setAnswered(true)}
      />
      <button
        type="button"
        className="exercise-screen__next"
        data-testid="next-button"
        disabled={!answered}
        onClick={handleNext}
      >
        {t("exercise.next_button")}
      </button>
    </div>
  );
}
