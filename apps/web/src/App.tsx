import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  Checkpoint,
  Level,
  ResolvedLesson,
} from "@chesspath/lesson-engine";
import type { AiLevelConfig } from "@chesspath/engine-adapter";
import aiLevelsData from "../../../data/ai-levels.json";
import { CheckpointScreen } from "./checkpoint/CheckpointScreen";
import type { DisplayExercise } from "./exercise/ExerciseBoard";
import { LessonFlow, type ExplanationBlock } from "./lesson/LessonFlow";
import { PracticeScreen } from "./practice/PracticeScreen";
import { RoadmapScreen } from "./roadmap/RoadmapScreen";
import { createWebContentLoader } from "./content/webContentLoader";
import { localize, type LocalizedText } from "./i18n/localize";
import { isLessonCompleted, loadProgress } from "./progress/progressEvents";

const LEVEL_ID = "level-0";
const AI_LEVELS = aiLevelsData as AiLevelConfig[];

function resolveAiLevel(level: Level | null): {
  aiLevelId: string | undefined;
  aiLevel: AiLevelConfig | undefined;
} {
  const aiLevelId = (level?.practice as { aiLevelId?: string } | undefined)
    ?.aiLevelId;
  return { aiLevelId, aiLevel: AI_LEVELS.find((lvl) => lvl.id === aiLevelId) };
}

type View = "roadmap" | "lesson" | "checkpoint" | "practice";

interface CheckpointData {
  checkpoint: Checkpoint;
  exercises: DisplayExercise[];
  completedLessonIds: Set<string>;
  lessonTitles: Record<string, string>;
  exercisePrompts: Record<string, string>;
}

export default function App() {
  const { t, i18n } = useTranslation();
  const [level, setLevel] = useState<Level | null>(null);
  const [lessons, setLessons] = useState<ResolvedLesson[]>([]);
  const [view, setView] = useState<View>("roadmap");
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [checkpointData, setCheckpointData] = useState<CheckpointData | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  // C10/R-004: the lessons list is needed again every time we're about to
  // show the checkpoint, to recompute completedLessonIds from *current*
  // progress (not the progress snapshot from page-load time) -- a ref
  // avoids re-fetching content just to re-check completion.
  const lessonsRef = useRef<ResolvedLesson[]>([]);
  const levelRef = useRef<Level | null>(null);

  // C10/R-004: completedLessonIds must be computed fresh at the moment the
  // checkpoint is about to be shown, not baked in once at page-load time --
  // otherwise finishing a lesson live (not via reload) still shows it as
  // incomplete, since checkpointData was set before that lesson_* progress
  // existed.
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
  const load = useCallback(() => {
    setFailed(false);
    const loader = createWebContentLoader();
    loader
      .loadLevel(LEVEL_ID)
      .then(async (lvl) => {
        const loadedLessons = await Promise.all(
          lvl.lessonIds.map((id) => loader.loadLesson(id)),
        );
        lessonsRef.current = loadedLessons;
        levelRef.current = lvl;
        setLevel(lvl);
        setLessons(loadedLessons);
        // All lessons done on reload resumes into the checkpoint (AC1).
        const progress = loadProgress(window.localStorage);
        const allDone = loadedLessons.every((l) =>
          isLessonCompleted(progress, l.id, l.exerciseIds, !!l.test),
        );
        if (allDone && lvl.checkpoints?.[0]) await enterCheckpoint();
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Khoa review (PR #58 non-blocker 2): logging from the render body fires
  // on every re-render while aiLevelId stays unresolved (e.g. the learner
  // stays on this view and the app re-renders for an unrelated reason) --
  // an effect only re-logs when view/level actually change.
  useEffect(() => {
    if (view !== "practice" || !level) return;
    const { aiLevelId, aiLevel } = resolveAiLevel(level);
    if (!aiLevel) {
      console.error(
        `practice: no AiLevelConfig found for aiLevelId "${aiLevelId}"`,
      );
    }
  }, [view, level]);

  // GWT-R009-01: no checkpoint configured for the level means no checkpoint.
  //
  // TODO(C9, navigation/roadmap): hardcodes the level's first checkpoint.
  // Fine while level-0 has exactly one; needs picking the checkpoint for the
  // level/position the learner is actually at once there's real navigation
  // between levels (Khoa review, PR #44).
  async function enterCheckpoint() {
    const checkpoint = levelRef.current?.checkpoints?.[0];
    if (!checkpoint) {
      setView("roadmap");
      return;
    }
    const loader = createWebContentLoader();
    const checkpointExercises = (await Promise.all(
      checkpoint.exerciseIds.map((id) => loader.loadExercise(id)),
    )) as DisplayExercise[];
    // Khoa review (PR #44): the checkpoint's "missing lessons"/"wrong
    // answers" lists must show the real title/prompt, not raw ids --
    // resolved here (app layer owns locale + progress, same as
    // completedLessonIds above), not inside CheckpointScreen.
    const lang = i18n.language;
    const lessonTitles: Record<string, string> = {};
    for (const l of lessonsRef.current) {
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
    setView("checkpoint");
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

  if (!level || lessons.length === 0) {
    return (
      <div id="app">
        <p data-testid="lesson-loading">{t("lesson.loading")}</p>
      </div>
    );
  }

  if (view === "practice") {
    const { aiLevel } = resolveAiLevel(level);
    if (aiLevel) {
      return (
        <div id="app">
          <PracticeScreen aiLevel={aiLevel} onExit={() => setView("roadmap")} />
        </div>
      );
    }
  }

  if (view === "checkpoint" && checkpointData) {
    return (
      <div id="app">
        <CheckpointScreen
          checkpoint={checkpointData.checkpoint}
          exercises={checkpointData.exercises}
          completedLessonIds={checkpointData.completedLessonIds}
          lessonTitles={checkpointData.lessonTitles}
          exercisePrompts={checkpointData.exercisePrompts}
          onExit={() => setView("roadmap")}
          onPracticeMatch={() => setView("practice")}
        />
      </div>
    );
  }

  if (view === "lesson" && selectedLessonId) {
    const lesson = lessons.find((l) => l.id === selectedLessonId);
    if (lesson) {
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
            onLessonComplete={enterCheckpoint}
          />
        </div>
      );
    }
  }

  const lang = i18n.language;
  const completed = completedLessonIds();
  return (
    <div id="app">
      <RoadmapScreen
        levelTitle={
          localize(level.title as LocalizedText | undefined, lang) ?? level.id
        }
        lessons={lessons.map((l) => ({
          id: l.id,
          title: localize(l.title as LocalizedText | undefined, lang) ?? l.id,
          completed: completed.has(l.id),
        }))}
        onSelectLesson={(id) => {
          setSelectedLessonId(id);
          setView("lesson");
        }}
        onPracticeMatch={() => setView("practice")}
      />
    </div>
  );
}
