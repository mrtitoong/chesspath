import {
  applyUci,
  createGame,
  status,
  type Game,
  type InvalidMoveError,
} from "@chesspath/chess-core";
import { EngineAdapter, type EngineWorker } from "./index";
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

export type PracticeMoveOutcome =
  | { ok: true; fen: string; result: PracticeResult | null }
  | { ok: false; error: InvalidMoveError };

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
  private readonly gameSeed: number;
  private game: Game;
  private result: PracticeResult | null = null;
  private aiPlyCount = 0;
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
    if (this.learnerColor === "b" && !this.result) {
      await this.playAiMove();
    }
    return { ok: true, fen: this.game.fen, result: this.result };
  }

  async playLearnerMove(uci: string): Promise<PracticeMoveOutcome> {
    if (this.result) {
      throw new Error("PracticeSession: game already ended");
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
   * GWT-R009-07/TC-C11-11b: AI always accepts when alwaysAcceptDraw is set
   * (no engine round-trip needed, so this settles synchronously, well within
   * the 1s budget). No AI level declines a draw today (every entry in
   * data/ai-levels.json has alwaysAcceptDraw: true) - a decline path isn't
   * specified by any GWT/AC yet, so this throws rather than fabricate one.
   */
  offerDraw(): PracticeResult {
    if (this.result) {
      throw new Error("PracticeSession: game already ended");
    }
    if (!this.aiLevel.alwaysAcceptDraw) {
      throw new Error(
        "PracticeSession: this AI level never accepts a draw offer and no decline behavior is specified yet",
      );
    }
    this.finish({ outcome: "draw", reason: "draw-offer" });
    return this.result!;
  }

  /** TC-C11-10: ends immediately, no AI confirmation needed. */
  resign(): PracticeResult {
    if (this.result) {
      throw new Error("PracticeSession: game already ended");
    }
    this.finish({ outcome: "loss", reason: "resignation" });
    return this.result!;
  }

  dispose(): void {
    this.adapter.dispose();
  }

  private async playAiMove(): Promise<void> {
    const seed = moveSeed(this.gameSeed, this.aiPlyCount);
    this.aiPlyCount += 1;
    const startedAt = Date.now();
    const goResult = await this.adapter.go({
      depth: this.aiLevel.weakened.depth,
      multipv: this.aiLevel.weakened.multiPv,
      timeoutMs: this.aiLevel.timeoutMs,
    });
    const elapsedMs = Date.now() - startedAt;
    // GWT-R009-02/B2: dev-console timing log, not user-facing text.
    console.debug(
      `[R-009 practice] AI move ply=${this.aiPlyCount} elapsedMs=${elapsedMs}`,
    );
    if (!goResult.multipv || goResult.multipv.length === 0) {
      throw new Error(
        "PracticeSession: engine returned no MultiPV candidates to select from",
      );
    }
    const uci = selectWeakenedMove(
      goResult.multipv,
      this.aiLevel.weakened,
      seed,
    );
    const applied = applyUci(this.game, uci);
    if (!applied.ok) {
      throw new Error(
        `PracticeSession: engine returned an illegal move (${uci}): ${applied.error.reason}`,
      );
    }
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
    this.result = result;
  }
}
