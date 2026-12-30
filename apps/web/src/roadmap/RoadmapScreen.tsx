import { useTranslation } from "react-i18next";
import "./roadmap.css";

export interface RoadmapLesson {
  id: string;
  title: string;
  completed: boolean;
}

// first-playable.md §5.1: only Cấp 0's card (full 10-card grid out of scope).
export function RoadmapScreen({
  levelTitle,
  lessons,
  onSelectLesson,
  onPracticeMatch,
}: {
  levelTitle: string;
  lessons: RoadmapLesson[];
  onSelectLesson: (lessonId: string) => void;
  onPracticeMatch: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="roadmap-screen" data-testid="roadmap-screen">
      <h1>{t("roadmap.title")}</h1>
      <div
        className="roadmap-screen__level-card"
        data-testid="level-card-level-0"
      >
        <h2>{levelTitle}</h2>
        <ul data-testid="lesson-list">
          {lessons.map((lesson, i) => (
            <li key={lesson.id}>
              <button
                type="button"
                className="roadmap-screen__button"
                data-testid={`lesson-select-${lesson.id}`}
                onClick={() => onSelectLesson(lesson.id)}
              >
                {t("lesson.header.title", {
                  n: i + 1,
                  lessonName: lesson.title,
                })}
                {lesson.completed ? " ✓" : ""}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="roadmap-screen__button"
          data-testid="practice-match-button"
          onClick={onPracticeMatch}
        >
          {t("checkpoint.practice_button")}
        </button>
      </div>
    </div>
  );
}
