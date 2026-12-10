import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { computeStatus, uciToMove, type RuleStatus } from "./rules";

// Thin, import-pure wrapper around chess.js (TDD §3): this is the public
// surface the web client and lesson-engine should depend on instead of
// chess.js directly, so the underlying move-generator can be swapped later
// without touching call sites. Errors are returned (Result-style), not
// thrown, so callers never need try/catch for expected, player-facing
// failures (bad FEN, illegal move).

export class Game {
  constructor(readonly chess: Chess) {}

  get fen(): string {
    return this.chess.fen();
  }

  get turn(): Color {
    return this.chess.turn();
  }
}

export interface InvalidFenError {
  kind: "invalid-fen";
  fen: string;
  reason: string;
}

export interface InvalidMoveError {
  kind: "invalid-move";
  uci: string;
  reason: string;
}

export type CreateGameResult =
  { ok: true; game: Game } | { ok: false; error: InvalidFenError };

export type ApplyUciResult =
  { ok: true; game: Game } | { ok: false; error: InvalidMoveError };

export interface LegalMove {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
  san: string;
}

// chess.js's own constructor throws a plain Error on any invalid FEN,
// including one missing a king (e.g. "Invalid FEN: missing white king") --
// there is no chess.js option to validate this without constructing. We
// catch that throw here so callers get a typed, catch-free result instead.
export function createGame(fen?: string): CreateGameResult {
  try {
    const chess = fen === undefined ? new Chess() : new Chess(fen);
    return { ok: true, game: new Game(chess) };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: { kind: "invalid-fen", fen: fen ?? "(default)", reason },
    };
  }
}

export function legalMoves(game: Game, square?: Square): LegalMove[] {
  const moves = square
    ? game.chess.moves({ square, verbose: true })
    : game.chess.moves({ verbose: true });
  return moves.map((move) => ({
    from: move.from,
    to: move.to,
    promotion: move.promotion,
    san: move.san,
  }));
}

// Applies on a clone of `game`'s position: on an illegal move, chess.js
// throws and this returns an error while `game` itself is left completely
// untouched (AC2); on success, a new Game wraps the moved-to position and
// the original `game` is still untouched, so callers can keep the previous
// state around (e.g. for undo) without relying on chess.js's own in-place
// mutation semantics.
export function applyUci(game: Game, uci: string): ApplyUciResult {
  const clone = new Chess(game.chess.fen());
  try {
    clone.move(uciToMove(uci));
    return { ok: true, game: new Game(clone) };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return { ok: false, error: { kind: "invalid-move", uci, reason } };
  }
}

export function status(game: Game): RuleStatus {
  return computeStatus(game.chess);
}

export function isSquareAttacked(
  game: Game,
  square: Square,
  byColor: Color,
): boolean {
  return game.chess.isAttacked(square, byColor);
}
