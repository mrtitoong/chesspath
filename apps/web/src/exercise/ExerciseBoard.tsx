import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  evaluateMoveAttempt,
  evaluateSquareClick,
  evaluateSquareTap,
  evaluateTrueFalseAnswer,
  isClickSquareExercise,
  isMoveExercise,
  isPiecePlacementExercise,
  isTrueFalseExercise,
  type Exercise,
} from "@chesspath/lesson-engine";
import { BoardView } from "../board/BoardView";
import { EMPTY_FEN, isValidFen, placePieceOnFen } from "../board/fen";
import type { Square } from "../board/types";
import { localize, type LocalizedText } from "../i18n/localize";
import "./exercise.css";

// Display-only content fields not modeled by lesson-engine's Exercise type.
export interface DisplayExercise extends Exercise {
  fen?: string;
  prompt?: LocalizedText;
  hint?: LocalizedText;
  feedback?: { correct?: LocalizedText; wrong?: LocalizedText };
  options?: { true?: LocalizedText; false?: LocalizedText };
}

type Phase = "pending" | "correct" | "wrong";

// Connects click_square, true_false and placePiece (onSquareTap) to
// BoardView (first-playable.md §2, core-loop.md §4.3, R-003/C5). Callers
// must remount on exercise change via key={exercise.id} (C5) -- this
// component does not reset its own state when the exercise prop changes.
export function ExerciseBoard({
  exercise,
  onCorrect,
  onWrongAttempt,
  hintsEnabled = true,
}: {
  exercise: DisplayExercise;
  onCorrect?: () => void;
  onWrongAttempt?: () => void;
  /** Lesson test questions disallow hints (lesson JSON `test.hintsAllowed`). */
  hintsEnabled?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [hintAvailable, setHintAvailable] = useState(false);
  const [phase, setPhase] = useState<Phase>("pending");
  const [placedSquare, setPlacedSquare] = useState<Square | null>(null);
  const [solvedFen, setSolvedFen] = useState<string | null>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  const isTrueFalse = isTrueFalseExercise(exercise);
  const isMove = isMoveExercise(exercise);
  // Read before narrowing `exercise` below, which would widen this field.
  const trueFalseOptions = exercise.options;
  const fen = isValidFen(exercise.fen) ? exercise.fen : EMPTY_FEN;
  const displayFen =
    solvedFen ??
    (placedSquare && isPiecePlacementExercise(exercise)
      ? placePieceOnFen(fen, placedSquare, exercise.placePiece)
      : fen);

  function registerWrongAttempt(result: {
    wrongAttempts: number;
    hintAvailable: boolean;
  }) {
    setWrongAttempts(result.wrongAttempts);
    setHintAvailable(hintsEnabled && result.hintAvailable);
    setPhase("wrong");
    onWrongAttempt?.();
  }

  function markCorrect() {
    setPhase("correct");
    onCorrect?.();
  }

  function handleSquareTap(square: Square) {
    if (phase === "correct") {
      return;
    }
    if (isPiecePlacementExercise(exercise)) {
      const result = evaluateSquareTap(exercise, square, wrongAttempts);
      if (result.status === "correct") {
        setPlacedSquare(square);
        markCorrect();
      } else if (result.status === "wrong") {
        registerWrongAttempt(result);
      }
      // "rejected" is a no-op: no feedback, no wrong-attempt count (§4.3).
      return;
    }
    if (isClickSquareExercise(exercise)) {
      const result = evaluateSquareClick(exercise, square, wrongAttempts);
      if (result.status === "correct") {
        markCorrect();
      } else {
        registerWrongAttempt(result);
      }
    }
  }

  function handleMoveAttempt(uci: string) {
    if (!isMoveExercise(exercise) || phase === "correct") {
      return;
    }
    const result = evaluateMoveAttempt(exercise, uci, wrongAttempts);
    if (result.status === "correct") {
      setSolvedFen(result.fen);
      markCorrect();
    } else if (result.status === "wrong") {
      registerWrongAttempt(result);
    }
    // "rejected" (chess-illegal or malformed uci) is a no-op: no feedback,
    // no wrong-attempt count, no new fen -- BoardView's own
    // snapPositionIfRejected then snaps the piece back (§4.3).
  }

  function handleTrueFalseAnswer(answer: boolean) {
    if (!isTrueFalseExercise(exercise) || phase === "correct") {
      return;
    }
    const result = evaluateTrueFalseAnswer(exercise, answer, wrongAttempts);
    if (result.status === "correct") {
      markCorrect();
    } else {
      registerWrongAttempt(result);
    }
  }

  const feedbackText =
    phase === "correct"
      ? localize(exercise.feedback?.correct, lang)
      : phase === "wrong"
        ? (localize(exercise.feedback?.wrong, lang) ??
          t("exercise.feedback.generic_wrong"))
        : undefined;
  const promptText = localize(exercise.prompt, lang);
  const hintText = localize(exercise.hint, lang);

  return (
    <div data-testid="exercise-board" data-phase={phase}>
      {promptText && <p data-testid="exercise-prompt">{promptText}</p>}
      <BoardView
        fen={displayFen}
        interactive={phase !== "correct" && !isTrueFalse}
        inputMode={isMove ? "drag" : "tap"}
        onSquareTap={handleSquareTap}
        onMoveAttempt={handleMoveAttempt}
      />
      {isTrueFalse && (
        <div data-testid="true-false-options">
          <button
            type="button"
            className="exercise-board__option-button"
            disabled={phase === "correct"}
            onClick={() => handleTrueFalseAnswer(true)}
          >
            {localize(trueFalseOptions?.true, lang)}
          </button>
          <button
            type="button"
            className="exercise-board__option-button"
            disabled={phase === "correct"}
            onClick={() => handleTrueFalseAnswer(false)}
          >
            {localize(trueFalseOptions?.false, lang)}
          </button>
        </div>
      )}
      {feedbackText && <p data-testid="exercise-feedback">{feedbackText}</p>}
      {hintAvailable && phase !== "correct" && (
        <>
          {/* Scrolls/focuses the hint into view -- mobile keeps it visible
              right under the board already, but desktop's 40/60 split can
              put it below the fold (first-playable.md §5.2). */}
          <button
            type="button"
            data-testid="hint-button"
            className="exercise-board__hint-button"
            onClick={() => hintRef.current?.focus()}
          >
            {t("exercise.hint_button")}
          </button>
          <p ref={hintRef} tabIndex={-1} data-testid="exercise-hint">
            {hintText}
          </p>
        </>
      )}
    </div>
  );
}
