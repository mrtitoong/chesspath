import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  evaluateSquareClick,
  evaluateSquareTap,
  evaluateTrueFalseAnswer,
  isClickSquareExercise,
  isPiecePlacementExercise,
  isTrueFalseExercise,
  type Exercise,
} from "@chesspath/lesson-engine";
import { BoardView } from "../board/BoardView";
import { placePieceOnFen } from "../board/fen";
import type { Square } from "../board/types";
import { localize, type LocalizedText } from "../i18n/localize";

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
// BoardView (first-playable.md §2, core-loop.md §4.3, R-003/C5).
export function ExerciseBoard({ exercise }: { exercise: DisplayExercise }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [hintAvailable, setHintAvailable] = useState(false);
  const [phase, setPhase] = useState<Phase>("pending");
  const [placedSquare, setPlacedSquare] = useState<Square | null>(null);

  useEffect(() => {
    setWrongAttempts(0);
    setHintAvailable(false);
    setPhase("pending");
    setPlacedSquare(null);
  }, [exercise.id]);

  const isTrueFalse = isTrueFalseExercise(exercise);
  // Read before narrowing `exercise` below, which would widen this field.
  const trueFalseOptions = exercise.options;
  const fen = exercise.fen ?? "";
  const displayFen =
    placedSquare && isPiecePlacementExercise(exercise)
      ? placePieceOnFen(fen, placedSquare, exercise.placePiece)
      : fen;

  function registerWrongAttempt(result: {
    wrongAttempts: number;
    hintAvailable: boolean;
  }) {
    setWrongAttempts(result.wrongAttempts);
    setHintAvailable(result.hintAvailable);
    setPhase("wrong");
  }

  function handleSquareTap(square: Square) {
    if (phase === "correct") {
      return;
    }
    if (isPiecePlacementExercise(exercise)) {
      const result = evaluateSquareTap(exercise, square, wrongAttempts);
      if (result.status === "correct") {
        setPlacedSquare(square);
        setPhase("correct");
      } else if (result.status === "wrong") {
        registerWrongAttempt(result);
      }
      // "rejected" is a no-op: no feedback, no wrong-attempt count (§4.3).
      return;
    }
    if (isClickSquareExercise(exercise)) {
      const result = evaluateSquareClick(exercise, square, wrongAttempts);
      if (result.status === "correct") {
        setPhase("correct");
      } else {
        registerWrongAttempt(result);
      }
    }
  }

  function handleTrueFalseAnswer(answer: boolean) {
    if (!isTrueFalseExercise(exercise) || phase === "correct") {
      return;
    }
    const result = evaluateTrueFalseAnswer(exercise, answer, wrongAttempts);
    if (result.status === "correct") {
      setPhase("correct");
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
        inputMode="tap"
        onSquareTap={handleSquareTap}
      />
      {isTrueFalse && (
        <div data-testid="true-false-options">
          <button
            type="button"
            disabled={phase === "correct"}
            onClick={() => handleTrueFalseAnswer(true)}
          >
            {localize(trueFalseOptions?.true, lang)}
          </button>
          <button
            type="button"
            disabled={phase === "correct"}
            onClick={() => handleTrueFalseAnswer(false)}
          >
            {localize(trueFalseOptions?.false, lang)}
          </button>
        </div>
      )}
      {feedbackText && <p data-testid="exercise-feedback">{feedbackText}</p>}
      {hintAvailable && phase !== "correct" && (
        <p data-testid="exercise-hint">{hintText}</p>
      )}
    </div>
  );
}
