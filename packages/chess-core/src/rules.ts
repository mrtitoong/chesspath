import { Chess } from "chess.js";

// Pure chess-rule functions, safe for the web client (TDD §3): no node:fs /
// node:path, no fixture loading. Fixture-driven test wiring lives in
// src/__tests__/rule-fixtures.ts instead.

export type RuleGroup =
  | "legal-moves"
  | "castling"
  | "en-passant"
  | "promotion"
  | "stalemate"
  | "checkmate"
  | "dead-position"
  | "article-6-9"
  | "draw-tournament"
  | "draw-casual";

export type RuleStatus =
  "check" | "checkmate" | "stalemate" | "dead-position" | "normal";

export interface RuleCase {
  id: string;
  group: RuleGroup;
  fen: string;
  moves?: string[];
  flags?: { timeout?: "w" | "b"; tournament?: boolean };
  expect: {
    legalMoves?: { from: string; accepted?: string[]; rejected?: string[] };
    status?: RuleStatus;
    canClaimDraw?: boolean;
    result?: "1-0" | "0-1" | "1/2-1/2" | "*";
  };
  source: string;
}

export function uciToMove(uci: string) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci.slice(4, 5) : undefined,
  };
}

export function buildChess(ruleCase: RuleCase): Chess {
  const chess = new Chess(ruleCase.fen);
  for (const uci of ruleCase.moves ?? []) {
    chess.move(uciToMove(uci));
  }
  return chess;
}

export function computeStatus(chess: Chess): RuleStatus {
  if (chess.isCheckmate()) return "checkmate";
  if (chess.isStalemate()) return "stalemate";
  if (chess.isCheck()) return "check";
  if (chess.isInsufficientMaterial()) return "dead-position";
  return "normal";
}

interface MaterialTally {
  pawns: number;
  rooks: number;
  queens: number;
  knights: number;
  bishops: number;
  bishopSquareColors: Set<number>;
}

function tallyMaterial(chess: Chess, color: "w" | "b"): MaterialTally {
  const tally: MaterialTally = {
    pawns: 0,
    rooks: 0,
    queens: 0,
    knights: 0,
    bishops: 0,
    bishopSquareColors: new Set<number>(),
  };

  for (const row of chess.board()) {
    for (const square of row) {
      if (!square || square.color !== color) continue;
      if (square.type === "p") tally.pawns++;
      else if (square.type === "r") tally.rooks++;
      else if (square.type === "q") tally.queens++;
      else if (square.type === "n") tally.knights++;
      else if (square.type === "b") {
        tally.bishops++;
        const file = square.square.charCodeAt(0) - "a".charCodeAt(0);
        const rank = Number(square.square[1]) - 1;
        tally.bishopSquareColors.add((file + rank) % 2);
      }
    }
  }

  return tally;
}

// FIDE Article 6.9: whether `attackerColor` could deliver checkmate under
// SOME legal continuation (even the most unskilled/cooperative play) -- a
// possibility check, not a forced-mate search. Unlike 5.2.2's mutual dead
// position check (isInsufficientMaterial()), this considers BOTH sides, as
// in scalachess's InsufficientMatingMaterial (lichess-org/scalachess,
// InsufficientMatingMaterial.scala):
//   - a lone knight is insufficient only when the flagged side has nothing
//     but king and/or queen (any rook, bishop, knight, or pawn on the
//     flagged side makes the knight sufficient, since that piece can
//     self-block the flagged king's escape squares);
//   - a lone bishop, or several same-colored bishops, is insufficient
//     unless the flagged side has a knight or a pawn, or there is a bishop
//     of the opposite square color anywhere on the board, on either side
//     (its queen/rook don't matter for this pattern).
// Two knights, a bishop+knight, or opposite-colored bishops are always
// sufficient regardless of the flagged side's material.
export function hasMatingMaterial(
  chess: Chess,
  attackerColor: "w" | "b",
  flaggedColor: "w" | "b",
): boolean {
  const attacker = tallyMaterial(chess, attackerColor);
  const flagged = tallyMaterial(chess, flaggedColor);

  if (attacker.pawns > 0 || attacker.rooks > 0 || attacker.queens > 0) {
    return true;
  }
  if (attacker.bishops >= 2 && attacker.bishopSquareColors.size === 2) {
    return true; // opposite-colored bishops
  }
  if (attacker.bishops >= 1 && attacker.knights >= 1) return true; // bishop + knight
  if (attacker.knights >= 2) return true; // two knights (helpmate possible)

  if (attacker.knights === 1 && attacker.bishops === 0) {
    const flaggedOnlyKingOrQueen =
      flagged.rooks === 0 &&
      flagged.bishops === 0 &&
      flagged.knights === 0 &&
      flagged.pawns === 0;
    return !flaggedOnlyKingOrQueen;
  }
  if (attacker.bishops >= 1 && attacker.knights === 0) {
    const bishopSquareColors = new Set([
      ...attacker.bishopSquareColors,
      ...flagged.bishopSquareColors,
    ]);
    return (
      bishopSquareColors.size === 2 || flagged.knights > 0 || flagged.pawns > 0
    );
  }
  return false; // bare king
}

export function evaluateTimeoutResult(
  chess: Chess,
  timeoutColor: "w" | "b",
): "1-0" | "0-1" | "1/2-1/2" {
  const opponent = timeoutColor === "w" ? "b" : "w";
  if (!hasMatingMaterial(chess, opponent, timeoutColor)) return "1/2-1/2";
  return opponent === "w" ? "1-0" : "0-1";
}

function positionKey(chess: Chess): string {
  return chess.fen().split(" ").slice(0, 4).join(" ");
}

function halfmoveClock(chess: Chess): number {
  return Number(chess.fen().split(" ")[4]);
}

export interface TournamentDrawState {
  repetitionCount: number;
  halfmoveClock: number;
  // ADR-003 tournament DrawPolicy: claimable at 3-fold repetition / 50 moves,
  // automatic only at 5-fold repetition / 75 moves.
  canClaimDraw: boolean;
  automaticDraw: boolean;
}

export function evaluateTournamentDraw(
  ruleCase: RuleCase,
): TournamentDrawState {
  const chess = new Chess(ruleCase.fen);
  const counts = new Map<string, number>();
  const bump = () => {
    const key = positionKey(chess);
    const next = (counts.get(key) ?? 0) + 1;
    counts.set(key, next);
    return next;
  };

  let repetitionCount = bump();
  for (const uci of ruleCase.moves ?? []) {
    chess.move(uciToMove(uci));
    repetitionCount = bump();
  }

  const clock = halfmoveClock(chess);
  return {
    repetitionCount,
    halfmoveClock: clock,
    canClaimDraw: repetitionCount >= 3 || clock >= 100,
    automaticDraw: repetitionCount >= 5 || clock >= 150,
  };
}

// A4/R-021 "DrawPolicy": casual auto-draws at 3-fold repetition / 50 moves;
// fide only makes those claimable (canClaimDraw) and auto-draws at 5-fold /
// 75 moves instead (same thresholds as evaluateTournamentDraw above, kept
// separate per F3 -- that function's RuleCase-typed signature is deferred
// tech debt, not something this new code should inherit).
export type DrawPolicyKind = "casual" | "fide";

export interface DrawPolicyResult {
  repetitionCount: number;
  halfmoveClock: number;
  canClaimDraw: boolean;
  isDraw: boolean;
}

/**
 * Evaluates the casual/fide repetition and halfmove-clock draw rules for a
 * position reached by replaying `moves` (UCI) from `fen`.
 *
 * Article 5.2.2 (dead position) is merged into this result: a dead position
 * is an automatic, policy-independent draw (`isDraw: true`,
 * `canClaimDraw: true`), checked ahead of the repetition/clock thresholds.
 *
 * Article 6.9 (flag-fall vs. a side with no mating material) is NOT covered
 * here -- it only applies on a timeout, which this function has no concept
 * of. Callers resolving a timeout must combine this with
 * `evaluateTimeoutResult` (and/or `computeStatus`) separately; do not infer
 * an Article 6.9 outcome from this result alone.
 *
 * Throws if `moves` contains a move that is illegal from the position it is
 * played from (same as the underlying chess.js `move()` call).
 *
 * Signature is (fen, moves) by design (see F3) -- never RuleCase. The
 * Game-accepting overload lives in game.ts, which can import this and the
 * Game type together without the circular import rules.ts<->game.ts would
 * otherwise require.
 */
export function evaluateDrawPolicy(
  fen: string,
  moves: readonly string[],
  policy: DrawPolicyKind,
): DrawPolicyResult {
  const chess = new Chess(fen);
  const counts = new Map<string, number>();
  const bump = () => {
    const key = positionKey(chess);
    const next = (counts.get(key) ?? 0) + 1;
    counts.set(key, next);
    return next;
  };

  let repetitionCount = bump();
  for (const uci of moves) {
    chess.move(uciToMove(uci));
    repetitionCount = bump();
  }

  const clock = halfmoveClock(chess);

  // FIDE 9.6.2 / Article 5.1.1: checkmate on the triggering move always
  // ends the game outright, taking precedence over whatever
  // repetition/move-count threshold that same move happened to also cross.
  if (chess.isCheckmate()) {
    return {
      repetitionCount,
      halfmoveClock: clock,
      canClaimDraw: false,
      isDraw: false,
    };
  }

  // Article 5.2.2: a dead position is an automatic draw regardless of
  // policy, repetition count, or halfmove clock.
  if (chess.isInsufficientMaterial()) {
    return {
      repetitionCount,
      halfmoveClock: clock,
      canClaimDraw: true,
      isDraw: true,
    };
  }

  if (policy === "casual") {
    return {
      repetitionCount,
      halfmoveClock: clock,
      canClaimDraw: false,
      isDraw: repetitionCount >= 3 || clock >= 100,
    };
  }

  return {
    repetitionCount,
    halfmoveClock: clock,
    canClaimDraw: repetitionCount >= 3 || clock >= 100,
    isDraw: repetitionCount >= 5 || clock >= 150,
  };
}
