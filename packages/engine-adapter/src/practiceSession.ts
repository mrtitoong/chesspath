import {
  applyUci,
  createGame,
  status,
  type Game,
  type InvalidMoveError,
} from "@chesspath/chess-core";
import { EngineAdapter, type EngineWorker, type GoResult } from "./index";
import {
  moveSeed,
  selectWeakenedMove,
  type WeakenedLevelConfig,
} from "./weakenedSelect";

/** data/schemas/ai-level.schema.json, mirrored (TDD §4.2/§4.3, B3a). */
export interface AiLevelConfig {
  schemaVersion: 1;
  id: string;
  tier: "weakened";
  alwaysAcceptDraw: boolean;
  timeoutMs: number;
  weakened: WeakenedLevelConfig;
}

export type PracticeOutcome = "win" | "loss" | "draw";

export type PracticeEndReason =
  | "checkmate"
  | "stalemate"
  | "dead-position"
  | "repetition"
  | "fifty-move"
  | "resignation"
  | "draw-offer";

/** From the learner's perspective: "win"/"loss" is the learner winning/losing. */
export interface PracticeResult {
  outcome: PracticeOutcome;
  reason: PracticeEndReason;
}

/** Rejected by practice-session turn/state rules (not a chess rule - see InvalidMoveError for that). */
export interface PracticeTurnError {
  kind: "ai-thinking" | "not-your-turn";
  reason: string;
}

export type PracticeMoveOutcome =
  | { ok: true; fen: string; result: PracticeResult | null }
  | { ok: false; error: InvalidMoveError | PracticeTurnError };

/** offerDraw()'s result: declined means the game continues (GDD core-loop.md §4.6, option A). */
export type DrawOfferOutcome =
  { accepted: true; result: PracticeResult } | { accepted: false };

/** i18n key placeholder (no locales translation.json entries yet - Nam's C11 UI adds the display text). */
export type PracticeEngineErrorCode =
  | "practice.engine.searchFailed"
  | "practice.engine.noMove"
  | "practice.engine.illegalMove";

/**
 * Thrown (not returned as {ok:false}) for genuine engine-side failures during playAiMove()/
 * retryAiMove() (PR #39 review, Khoa). Always recoverable by calling retryAiMove() again - never
 * leaves the session softlocked on the AI's turn.
 */
export class PracticeEngineError extends Error {
  constructor(
    public readonly code: PracticeEngineErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "PracticeEngineError";
  }
}

export interface PracticeSessionOptions {
  /** Defaults to the standard start position. */
  fen?: string;
  /** Defaults to "w" (learner plays white). */
  learnerColor?: "w" | "b";
  /**
   * Per-game seed for moveSeed(gameSeed, ply) (B3a/PR #34 review, Khoa: a
   * constant rngSeed from data/ai-levels.json would make every practice game
   * play out identically). Fix for deterministic replay in tests; production
   * callers should omit it so each game gets its own seed.
   */
  gameSeed?: number;
}

// Casual (non-tournament) draw-by-rule check (GWT-R009-05, D4/ADR-003 "ván
// thường"): auto-declares at the claimable threshold (3-fold / 50 moves)
// instead of chess-core rules.ts's tournament DrawPolicy, which only lets a
// player CLAIM at that threshold and auto-draws only at 5-fold/75 moves.
// Reimplemented here (not exported from chess-core) since the two policies
// intentionally differ and chess-core's are tournament-specific.
//
// chess.js 1.x FEN: fields [0..3] (board, side, castling, en passant) fully
// determine position equality for repetition (PR #39 review, Khoa).
function positionKey(fen: string): string {
  return fen.split(" ").slice(0, 4).join(" ");
}

function halfmoveClock(fen: string): number {
  return Number(fen.split(" ")[4]);
}

/**
 * Non-UI controller for one practice game vs a weakened-tier AI level (C11
 * engine half, R-009/R-020/R-021). Owns one EngineAdapter end to end: callers
 * supply only a Worker factory (same shape apps/web's stockfishWorkerFactory
 * provides) and must call dispose() when done (R-051, TC-C11-07/TC-B1-04).
 *
 * Intentionally stores nothing beyond its own lifetime: no history, no
 * rating, no unlock-state writes (GWT-R009-04) - that is the caller's choice
 * to make from the PracticeResult this returns, not this controller's job.
 */
export class PracticeSession {
  private readonly adapter: EngineAdapter;
  private readonly learnerColor: "w" | "b";
  /** QA replay (PR #39 review, Khoa): same gameSeed reproduces the same AI moves. */
  readonly gameSeed: number;
  private game: Game;
  private result: PracticeResult | null = null;
  private aiPlyCount = 0;
  private aiThinking = false;
  private readonly positionCounts = new Map<string, number>();

  constructor(
    createWorker: () => EngineWorker,
    private readonly aiLevel: AiLevelConfig,
    options: PracticeSessionOptions = {},
  ) {
    this.adapter = new EngineAdapter(createWorker);
    this.learnerColor = options.learnerColor ?? "w";
    this.gameSeed =
      options.gameSeed ?? (aiLevel.weakened.rngSeed ^ Date.now()) >>> 0;
    const created = createGame(options.fen);
    if (!created.ok) {
      throw new Error(
        `PracticeSession: invalid starting fen (${created.error.reason})`,
      );
    }
    this.game = created.game;
    this.bumpPosition();
  }

  get fen(): string {
    return this.game.fen;
  }

  /** null while the game is still in progress. */
  getResult(): PracticeResult | null {
    return this.result;
  }

  /**
   * Must be called once before playLearnerMove()/offerDraw() (mirrors
   * EngineAdapter.init()'s own contract). If the learner plays black, the AI
   * immediately plays the opening move.
   */
  async start(initTimeoutMs: number): Promise<PracticeMoveOutcome> {
    await this.adapter.init(initTimeoutMs);
    this.adapter.setPosition(this.game.fen);
    console.debug(`[R-009 practice] gameSeed=${this.gameSeed}`);
    if (this.learnerColor === "b" && !this.result) {
      await this.playAiMove();
    }
    return { ok: true, fen: this.game.fen, result: this.result };
  }

  /**
   * PR #39 review, Khoa: rejected with {ok:false} (not thrown) while the AI is
   * still searching, or when it is not the learner's turn - two overlapping
   * calls can no longer apply both sides' moves out of order.
   */
  async playLearnerMove(uci: string): Promise<PracticeMoveOutcome> {
    if (this.result) {
      throw new Error("PracticeSession: game already ended");
    }
    if (this.aiThinking) {
      return {
        ok: false,
        error: {
          kind: "ai-thinking",
          reason: "cannot play a learner move while the AI is still thinking",
        },
      };
    }
    if (this.game.turn !== this.learnerColor) {
      return {
        ok: false,
        error: {
          kind: "not-your-turn",
          reason: "it is not the learner's turn",
        },
      };
    }
    const applied = applyUci(this.game, uci);
    if (!applied.ok) {
      return { ok: false, error: applied.error };
    }
    this.game = applied.game;
    this.adapter.setPosition(this.game.fen);
    this.bumpPosition();
    this.checkRuleEnd(
      "win" /* learner just moved -> mate favors the learner */,
    );
    if (!this.result) {
      await this.playAiMove();
    }
    return { ok: true, fen: this.game.fen, result: this.result };
  }

  /**
   * Re-triggers the AI's move after playAiMove()/retryAiMove() threw a
   * PracticeEngineError (PR #39 review, Khoa: must never softlock on the
   * AI's turn). Guarded the same way as playLearnerMove(): rejected with
   * {ok:false} (not thrown) while a search is already in flight, or when it
   * is actually the learner's turn to move (PR #39 re-review, Khoa probes D/E).
   */
  async retryAiMove(): Promise<PracticeMoveOutcome> {
    if (this.result) {
      throw new Error("PracticeSession: game already ended");
    }
    if (this.aiThinking) {
      return {
        ok: false,
        error: {
          kind: "ai-thinking",
          reason: "the AI is already searching for a move",
        },
      };
    }
    if (this.game.turn === this.learnerColor) {
      return {
        ok: false,
        error: {
          kind: "not-your-turn",
          reason: "it is the learner's turn, not the AI's",
        },
      };
    }
    await this.playAiMove();
    return { ok: true, fen: this.game.fen, result: this.result };
  }

  /**
   * GWT-R009-07/TC-C11-11b: AI always accepts when alwaysAcceptDraw is set
   * (no engine round-trip needed, so this settles synchronously, well within
   * the 1s budget).
   *
   * Lan, 25/12 (core-loop.md §4.6, option A - every ai-levels.json entry
   * today has alwaysAcceptDraw: true, so this only matters once a future
   * level sets it to false): an AI level that never accepts always declines,
   * with a clear reason for the UI to show, instead of ending the game or
   * throwing. The game continues; the learner can keep playing or resign.
   */
  offerDraw(): DrawOfferOutcome {
    if (this.result) {
      throw new Error("PracticeSession: game already ended");
    }
    if (!this.aiLevel.alwaysAcceptDraw) {
      return { accepted: false };
    }
    this.stopAiSearch();
    this.finish({ outcome: "draw", reason: "draw-offer" });
    return { accepted: true, result: this.result! };
  }

  /** TC-C11-10: ends immediately, no AI confirmation needed. */
  resign(): PracticeResult {
    if (this.result) {
      throw new Error("PracticeSession: game already ended");
    }
    this.stopAiSearch();
    this.finish({ outcome: "loss", reason: "resignation" });
    return this.result!;
  }

  dispose(): void {
    this.adapter.dispose();
  }

  /** PR #39 review, Khoa: resign()/offerDraw() mid-search must try to cancel the live engine search. */
  private stopAiSearch(): void {
    if (this.aiThinking) {
      this.adapter.stop();
    }
  }

  private async playAiMove(): Promise<void> {
    const seed = moveSeed(this.gameSeed, this.aiPlyCount);
    this.aiThinking = true;
    const startedAt = Date.now();
    let goResult: GoResult;
    try {
      goResult = await this.adapter.go({
        depth: this.aiLevel.weakened.depth,
        multipv: this.aiLevel.weakened.multiPv,
        timeoutMs: this.aiLevel.timeoutMs,
      });
    } catch (error) {
      if (this.result) {
        // resign()/offerDraw() already settled the game while this search was in flight: discard.
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new PracticeEngineError(
        "practice.engine.searchFailed",
        `PracticeSession: engine search failed (${message})`,
      );
    } finally {
      this.aiThinking = false;
    }
    if (this.result) {
      // resign()/offerDraw() already settled the game while this search was in flight: discard.
      return;
    }
    const elapsedMs = Date.now() - startedAt;
    let uci: string;
    if (goResult.multipv && goResult.multipv.length > 0) {
      uci = selectWeakenedMove(goResult.multipv, this.aiLevel.weakened, seed);
    } else if (goResult.bestMove) {
      // TDD §8: no "info ... pv" lines but a bestmove was still returned - play it rather than softlock.
      uci = goResult.bestMove;
    } else {
      throw new PracticeEngineError(
        "practice.engine.noMove",
        "PracticeSession: engine returned no bestmove and no MultiPV candidates",
      );
    }
    const applied = applyUci(this.game, uci);
    if (!applied.ok) {
      // Re-assert the current position (PR #39 re-review, Khoa): the illegal
      // candidate came from moveSeed(gameSeed, aiPlyCount), which is not
      // incremented on failure, so without this the next retryAiMove() would
      // otherwise risk the same engine reply producing the same bad candidate.
      this.adapter.setPosition(this.game.fen);
      throw new PracticeEngineError(
        "practice.engine.illegalMove",
        `PracticeSession: engine returned an illegal move (${uci}): ${applied.error.reason}`,
      );
    }
    this.aiPlyCount += 1;
    // GWT-R009-02/B2: dev-console timing log, not user-facing text.
    console.debug(
      `[R-009 practice] AI move ply=${this.aiPlyCount} elapsedMs=${elapsedMs}`,
    );
    this.game = applied.game;
    this.adapter.setPosition(this.game.fen);
    this.bumpPosition();
    this.checkRuleEnd(
      "loss" /* AI just moved -> mate favors the AI, i.e. a learner loss */,
    );
  }

  private bumpPosition(): number {
    const key = positionKey(this.game.fen);
    const next = (this.positionCounts.get(key) ?? 0) + 1;
    this.positionCounts.set(key, next);
    return next;
  }

  /** moverOutcomeOnMate: the PracticeOutcome when the side that just moved delivers checkmate. */
  private checkRuleEnd(moverOutcomeOnMate: PracticeOutcome): void {
    if (this.result) {
      // resign()/offerDraw() may have settled the game already (PR #39 review, Khoa).
      return;
    }
    const ruleStatus = status(this.game);
    if (ruleStatus === "checkmate") {
      this.finish({ outcome: moverOutcomeOnMate, reason: "checkmate" });
      return;
    }
    if (ruleStatus === "stalemate") {
      this.finish({ outcome: "draw", reason: "stalemate" });
      return;
    }
    if (ruleStatus === "dead-position") {
      this.finish({ outcome: "draw", reason: "dead-position" });
      return;
    }
    const key = positionKey(this.game.fen);
    if ((this.positionCounts.get(key) ?? 0) >= 3) {
      this.finish({ outcome: "draw", reason: "repetition" });
      return;
    }
    if (halfmoveClock(this.game.fen) >= 100) {
      this.finish({ outcome: "draw", reason: "fifty-move" });
    }
  }

  private finish(result: PracticeResult): void {
    if (this.result) {
      // Never overwrite an already-settled result (PR #39 review, Khoa).
      return;
    }
    this.result = result;
  }
}
