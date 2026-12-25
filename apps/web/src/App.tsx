import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Checkpoint, ResolvedLesson } from "@chesspath/lesson-engine";
import { CheckpointScreen } from "./checkpoint/CheckpointScreen";
import type { DisplayExercise } from "./exercise/ExerciseBoard";
import { LessonFlow, type ExplanationBlock } from "./lesson/LessonFlow";
import { createWebContentLoader } from "./content/webContentLoader";
import { localize, type LocalizedText } from "./i18n/localize";
import { isLessonCompleted, loadProgress } from "./progress/progressEvents";

const LEVEL_ID = "level-0";
const LESSON_ID = "l0-board-01";

interface CheckpointData {
  checkpoint: Checkpoint;
  exercises: DisplayExercise[];
  completedLessonIds: Set<string>;
  lessonTitles: Record<string, string>;
  exercisePrompts: Record<string, string>;
}

export default function App() {
  const { t, i18n } = useTranslation();
  const [lesson, setLesson] = useState<ResolvedLesson | null>(null);
  const [checkpointData, setCheckpointData] = useState<CheckpointData | null>(
    null,
  );
  const [phase, setPhase] = useState<"lesson" | "checkpoint">("lesson");
  const [failed, setFailed] = useState(false);
  // C10/R-004: the lessons list is needed again every time we're about to
  // show the checkpoint, to recompute completedLessonIds from *current*
  // progress (not the progress snapshot from page-load time) -- a ref
  // avoids re-fetching content just to re-check completion.
  const lessonsRef = useRef<ResolvedLesson[]>([]);

  // C10/R-004: completedLessonIds must be computed fresh at the moment the
  // checkpoint is about to be shown, not baked in once at page-load time --
  // otherwise finishing the demo lesson live (not via reload) still shows
  // it as incomplete, since checkpointData was set before that lesson_*
  // progress existed.
  const completedLessonIds = useCallback(() => {
    const progress = loadProgress(window.localStorage);
    return new Set(
      lessonsRef.current
        .filter((l) =>
          isLessonCompleted(progress, l.id, l.exerciseIds, !!l.test),
        )
        .map((l) => l.id),
    );
  }, []);

  // Khoa review (PR #41, df7e46c): any load failure (not just
  // ContentNotFoundError -- e.g. a broken dynamic-import chunk) must show a
  // retry affordance instead of crashing the app.
  //
  // C10/R-004: also resolves level-0's checkpoint (if any) -- its
  // exerciseIds into real exercises, so eligibility/grading can run once
  // the demo lesson is done. This stays app-layer: lesson-engine only
  // resolves ids, it never reads apps/web's own progress storage.
  const load = useCallback(() => {
    setFailed(false);
    const loader = createWebContentLoader();
    loader
      .loadLevel(LEVEL_ID)
      .then(async (level) => {
        const lessons = await Promise.all(
          level.lessonIds.map((id) => loader.loadLesson(id)),
        );
        lessonsRef.current = lessons;
        const demoLesson = lessons.find((l) => l.id === LESSON_ID);
        if (!demoLesson) throw new Error(`lesson ${LESSON_ID} not in level`);
        setLesson(demoLesson);

        // TODO(C9, navigation/roadmap): hardcodes the level's first
        // checkpoint. Fine while level-0 has exactly one; needs picking the
        // checkpoint for the level/position the learner is actually at once
        // there's real navigation between levels (Khoa review, PR #44).
        const checkpoint = level.checkpoints?.[0];
        if (!checkpoint) {
          setCheckpointData(null);
          return;
        }
        const checkpointExercises = (await Promise.all(
          checkpoint.exerciseIds.map((id) => loader.loadExercise(id)),
        )) as DisplayExercise[];
        // Khoa review (PR #44): the checkpoint's "missing lessons"/"wrong
        // answers" lists must show the real title/prompt, not raw ids --
        // resolved here (app layer owns locale + progress, same as
        // completedLessonIds above), not inside CheckpointScreen.
        const lang = i18n.language;
        const lessonTitles: Record<string, string> = {};
        for (const l of lessons) {
          const title = localize(l.title as LocalizedText | undefined, lang);
          if (title) lessonTitles[l.id] = title;
        }
        const exercisePrompts: Record<string, string> = {};
        for (const ex of checkpointExercises) {
          const prompt = localize(ex.prompt, lang);
          if (prompt) exercisePrompts[ex.id] = prompt;
        }
        setCheckpointData({
          checkpoint,
          exercises: checkpointExercises,
          completedLessonIds: completedLessonIds(),
          lessonTitles,
          exercisePrompts,
        });
        // Reloading after the demo lesson is already done should land back
        // on the checkpoint, not replay "done" with no way forward -- but
        // only when there's somewhere to go (phase stays "lesson" otherwise,
        // so the normal explain/exercises/test/done flow still renders).
        const progress = loadProgress(window.localStorage);
        if (
          isLessonCompleted(
            progress,
            demoLesson.id,
            demoLesson.exerciseIds,
            !!demoLesson.test,
          )
        ) {
          setPhase("checkpoint");
        }
      })
      .catch(() => setFailed(true));
  }, [completedLessonIds]);

  useEffect(() => {
    load();
  }, [load]);

  function enterCheckpoint() {
    setCheckpointData(
      (prev) => prev && { ...prev, completedLessonIds: completedLessonIds() },
    );
    setPhase("checkpoint");
  }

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

  if (phase === "checkpoint" && checkpointData) {
    return (
      <div id="app">
        <CheckpointScreen
          checkpoint={checkpointData.checkpoint}
          exercises={checkpointData.exercises}
          completedLessonIds={checkpointData.completedLessonIds}
          lessonTitles={checkpointData.lessonTitles}
          exercisePrompts={checkpointData.exercisePrompts}
        />
      </div>
    );
  }

  return (
    <div id="app">
      <LessonFlow
        lessonId={lesson.id}
        explanation={lesson.explanation as ExplanationBlock[]}
        exercises={lesson.exercises as DisplayExercise[]}
        test={
          lesson.test && {
            exercises: lesson.test.exercises as DisplayExercise[],
          }
        }
        onLessonComplete={checkpointData ? enterCheckpoint : undefined}
      />
    </div>
  );
}
