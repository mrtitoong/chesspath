import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { computeStatus, uciToMove, type RuleStatus } from "./rules";

// Thin, import-pure wrapper around chess.js (TDD §3): this is the public
// surface the web client and lesson-engine should depend on instead of
// chess.js directly, so the underlying move-generator can be swapped later
// without touching call sites. Errors are returned (Result-style), not
// thrown, so callers never need try/catch for expected, player-facing
// failures (bad FEN, illegal move).

// Chess instances live off-class in this WeakMap, not as a public/readonly
// field, so a caller holding a Game can never reach chess.js directly (e.g.
// game.chess.move(...) to mutate state behind AC2's back, or
// new Game(new Chess(...)) to bypass createGame's FEN validation). index.ts
// exports only `type Game`, not the class value, so outside the package a
// Game can only come from createGame/applyUci.
const chessOf = new WeakMap<Game, Chess>();

function rawChess(game: Game): Chess {
  const chess = chessOf.get(game);
  if (!chess) throw new Error("Game: missing internal chess.js instance");
  return chess;
}

export class Game {
  constructor(chess: Chess) {
    chessOf.set(this, chess);
  }

  get fen(): string {
    return rawChess(this).fen();
  }

  get turn(): Color {
    return rawChess(this).turn();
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
  const chess = rawChess(game);
  const moves = square
    ? chess.moves({ square, verbose: true })
    : chess.moves({ verbose: true });
  return moves.map((move) => ({
    from: move.from,
    to: move.to,
    promotion: move.promotion,
    san: move.san,
  }));
}

// Full UCI shape (TDD §14.1.1 group 6): exactly from+to squares, plus an
// optional single promotion letter. chess.js's own .move() silently ignores
// an extraneous/incorrect promotion character when the move itself isn't a
// promotion (e.g. "e2e4q" from the start position just plays e2-e4), so that
// can't be the only gate -- this regex rejects malformed strings up front,
// and the actually-a-promotion check below rejects well-formed-but-wrong
// promotion characters.
const UCI_PATTERN = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

// Applies on a clone of `game`'s position: on an illegal move, chess.js
// throws and this returns an error while `game` itself is left completely
// untouched (AC2); on success, a new Game wraps the moved-to position and
// the original `game` is still untouched, so callers can keep the previous
// state around (e.g. for undo) without relying on chess.js's own in-place
// mutation semantics.
export function applyUci(game: Game, uci: string): ApplyUciResult {
  if (!UCI_PATTERN.test(uci)) {
    return {
      ok: false,
      error: { kind: "invalid-move", uci, reason: "not a valid UCI move" },
    };
  }

  const move = uciToMove(uci);
  const chess = rawChess(game);
  if (move.promotion) {
    const candidates = chess.moves({
      square: move.from as Square,
      verbose: true,
    });
    const isRealPromotion = candidates.some(
      (candidate) => candidate.to === move.to && candidate.promotion,
    );
    if (!isRealPromotion) {
      return {
        ok: false,
        error: {
          kind: "invalid-move",
          uci,
          reason: "promotion character given but this move is not a promotion",
        },
      };
    }
  }

  const clone = new Chess(chess.fen());
  try {
    clone.move(move);
    return { ok: true, game: new Game(clone) };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return { ok: false, error: { kind: "invalid-move", uci, reason } };
  }
}

export function status(game: Game): RuleStatus {
  return computeStatus(rawChess(game));
}

export function isSquareAttacked(
  game: Game,
  square: Square,
  byColor: Color,
): boolean {
  return rawChess(game).isAttacked(square, byColor);
}
