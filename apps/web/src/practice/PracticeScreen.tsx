import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  PracticeEngineError,
  PracticeSession,
  type AiLevelConfig,
  type EngineWorker,
  type PracticeEngineErrorCode,
  type PracticeResult,
} from "@chesspath/engine-adapter";
import { BoardView } from "../board/BoardView";
import { ENGINE_INIT_TIMEOUT_MS } from "../engine/engineClient";
import { createStockfishWorker } from "../engine/stockfishWorkerFactory";
import "./practice.css";

type Phase = "loading" | "playing" | "ended" | "load-failed";

// GWT-R009-01..07, first-playable.md §4 (R-009): one practice game vs
// PracticeSession's AI, learner always plays white. Owns the session's
// lifetime (creates it on mount/"Chơi lại", disposes on unmount/restart) --
// no history/rating/unlock-state is read or written here, matching
// PracticeSession's own non-persistence contract (GWT-R009-04: an abandoned
// game is simply never recorded in the first place).
export function PracticeScreen({
  aiLevel,
  createWorker = createStockfishWorker,
  onExit,
  onLevelUp,
}: {
  aiLevel: AiLevelConfig;
  /** Test seam: production defaults to the real Stockfish worker. */
  createWorker?: () => EngineWorker;
  onExit?: () => void;
  /** GWT-R009-06's "Lên mức kế" button -- undefined until a caller can act on it (no level-switch wiring yet, C9). */
  onLevelUp?: () => void;
}) {
  const { t } = useTranslation();
  const sessionRef = useRef<PracticeSession | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [fen, setFen] = useState("");
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [engineError, setEngineError] =
    useState<PracticeEngineErrorCode | null>(null);
  const [drawDeclined, setDrawDeclined] = useState(false);
  // GWT-R009-06 (first-playable.md §4): consecutive-win counter at this AI
  // level. Session-only by design (Lan, 25/12) -- not read in render, so a
  // ref (not state) avoids both an unneeded re-render per game and reading a
  // stale value from startGame's memoized closure (Khoa #57 non-blocker 1).
  const winStreakRef = useRef(0);
  const [levelUpSuggestionDismissed, setLevelUpSuggestionDismissed] =
    useState(false);

  const startGame = useCallback(() => {
    sessionRef.current?.dispose();
    setPhase("loading");
    setResult(null);
    setEngineError(null);
    setDrawDeclined(false);
    const session = new PracticeSession(createWorker, aiLevel);
    sessionRef.current = session;
    session
      .start(ENGINE_INIT_TIMEOUT_MS)
      .then((outcome) => {
        if (sessionRef.current !== session) {
          return; // superseded by a later startGame() (e.g. a fast "Chơi lại")
        }
        if (!outcome.ok) {
          // start() never actually returns {ok:false} today (no learner
          // move/turn check applies before the first move), but the return
          // type is shared with playLearnerMove()'s -- narrow defensively.
          setPhase("load-failed");
          return;
        }
        setFen(outcome.fen);
        if (outcome.result) {
          finishGame(outcome.result);
        } else {
          setPhase("playing");
        }
      })
      .catch((error) => {
        if (sessionRef.current === session) {
          // Khoa review #63 blocker 3: BUG-01 only closes once it's known
          // *why* the first init() failed (timeout vs. a worker error) --
          // this was previously swallowed silently.
          console.error(error);
          setPhase("load-failed");
        }
      });
  }, [aiLevel, createWorker]);

  useEffect(() => {
    startGame();
    return () => sessionRef.current?.dispose();
  }, [startGame]);

  // The streak is scoped to one AI level; switching levels starts it over.
  useEffect(() => {
    winStreakRef.current = 0;
  }, [aiLevel.id]);

  function finishGame(gameResult: PracticeResult) {
    setResult(gameResult);
    setPhase("ended");
    if (gameResult.outcome !== "win") {
      // GWT-R009-06: a loss/draw breaks the streak.
      winStreakRef.current = 0;
      setLevelUpSuggestionDismissed(true);
      return;
    }
    // GWT-R009-06 (Lan, 28/12): the suggestion fires once every 3 *new*
    // consecutive wins, not once the streak first reaches 3 and then on
    // every win after -- so the counter resets right when it fires (wins
    // 1,2,3 -> show, 4,5 -> quiet, 6 -> show again), independent of whether
    // the learner picked a button on the previous suggestion.
    const nextStreak = winStreakRef.current + 1;
    if (nextStreak >= 3) {
      winStreakRef.current = 0;
      setLevelUpSuggestionDismissed(false);
    } else {
      winStreakRef.current = nextStreak;
      setLevelUpSuggestionDismissed(true);
    }
  }

  function applyMoveOutcome(outcome: {
    fen: string;
    result: PracticeResult | null;
  }) {
    setFen(outcome.fen);
    if (outcome.result) {
      finishGame(outcome.result);
    }
  }

  async function handleMoveAttempt(uci: string) {
    const session = sessionRef.current;
    if (!session || phase !== "playing") {
      return;
    }
    setDrawDeclined(false);
    try {
      const outcome = await session.playLearnerMove(uci);
      if (sessionRef.current !== session) {
        return; // superseded by a startGame() that ran while this await was pending (PR #49 review, Khoa).
      }
      if (outcome.ok) {
        applyMoveOutcome(outcome);
      }
      // {ok:false}: illegal move or a turn-order rejection -- BoardView snaps
      // itself back since `fen` state here never changes.
    } catch (error) {
      if (sessionRef.current !== session) {
        return;
      }
      if (!(error instanceof PracticeEngineError)) {
        throw error;
      }
      setEngineError(error.code);
    }
  }

  async function handleRetryAiMove() {
    const session = sessionRef.current;
    if (!session) {
      return;
    }
    setEngineError(null);
    try {
      const outcome = await session.retryAiMove();
      if (sessionRef.current !== session) {
        return; // superseded by a startGame() that ran while this await was pending (PR #49 review, Khoa).
      }
      if (outcome.ok) {
        applyMoveOutcome(outcome);
      }
    } catch (error) {
      if (sessionRef.current !== session) {
        return;
      }
      if (!(error instanceof PracticeEngineError)) {
        throw error;
      }
      setEngineError(error.code);
    }
  }

  function handleOfferDraw() {
    const session = sessionRef.current;
    if (!session || phase !== "playing") {
      return;
    }
    const outcome = session.offerDraw();
    if (outcome.accepted) {
      finishGame(outcome.result);
    } else {
      // Lan, 25/12 (core-loop.md §4.6, option A): not yet reachable with
      // today's single AI level (alwaysAcceptDraw: true), but handled for
      // when a future level sets it to false.
      setDrawDeclined(true);
    }
  }

  function handleResign() {
    const session = sessionRef.current;
    if (!session || phase !== "playing") {
      return;
    }
    finishGame(session.resign());
  }

  function handleLevelUpSuggestionChoice() {
    onLevelUp?.();
    setLevelUpSuggestionDismissed(true);
  }

  function handleStaySuggestionChoice() {
    setLevelUpSuggestionDismissed(true);
  }

  if (phase === "loading") {
    return (
      <div className="practice-screen">
        <p data-testid="practice-loading">{t("practice.loading")}</p>
      </div>
    );
  }

  if (phase === "load-failed") {
    return (
      <div className="practice-screen">
        <p data-testid="practice-load-failed">{t("practice.load_failed")}</p>
        <button
          type="button"
          className="practice-screen__button"
          data-testid="practice-retry-button"
          onClick={startGame}
        >
          {t("lesson.retry_button")}
        </button>
      </div>
    );
  }

  if (phase === "ended" && result) {
    // GWT-R009-06: non-blocking, doesn't auto-switch level. finishGame()
    // already decides whether this win is the 3rd-in-a-row (and resets the
    // streak when it is), so only the dismissed flag gates display here.
    const showLevelUpSuggestion =
      result.outcome === "win" && !levelUpSuggestionDismissed;
    return (
      <div className="practice-screen">
        <p data-testid="practice-result">{t(`result.${result.outcome}`)}</p>
        {showLevelUpSuggestion && (
          <div data-testid="practice-level-up-suggestion">
            <p>
              {t(
                onLevelUp
                  ? "practice.suggestion.message"
                  : "practice.suggestion.no_next_level_message",
              )}
            </p>
            {onLevelUp && (
              <button
                type="button"
                className="practice-screen__button"
                data-testid="level-up-button"
                onClick={handleLevelUpSuggestionChoice}
              >
                {t("practice.suggestion.level_up_button")}
              </button>
            )}
            <button
              type="button"
              className="practice-screen__button"
              data-testid="stay-at-level-button"
              onClick={handleStaySuggestionChoice}
            >
              {t("practice.suggestion.stay_button")}
            </button>
          </div>
        )}
        <button
          type="button"
          className="practice-screen__button"
          data-testid="play-again-button"
          onClick={startGame}
        >
          {t("result.button.play_again")}
        </button>
        {onExit && (
          <button
            type="button"
            className="practice-screen__button"
            data-testid="back-to-roadmap-button"
            onClick={onExit}
          >
            {t("result.button.back_to_roadmap")}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="practice-screen">
      <h1 className="practice-screen__title">{t("practice.header.title")}</h1>
      <BoardView fen={fen} inputMode="drag" onMoveAttempt={handleMoveAttempt} />
      {engineError && (
        <div data-testid="practice-engine-error">
          <p>{t(engineError)}</p>
          <button
            type="button"
            className="practice-screen__button"
            data-testid="retry-ai-move-button"
            onClick={handleRetryAiMove}
          >
            {t("practice.engine.retry_button")}
          </button>
        </div>
      )}
      {drawDeclined && (
        <p data-testid="practice-draw-declined">
          {t("practice.draw_declined")}
        </p>
      )}
      <button
        type="button"
        className="practice-screen__button"
        data-testid="offer-draw-button"
        onClick={handleOfferDraw}
      >
        {t("practice.button.offer_draw")}
      </button>
      <button
        type="button"
        className="practice-screen__button"
        data-testid="resign-button"
        onClick={handleResign}
      >
        {t("practice.button.resign")}
      </button>
    </div>
  );
}
