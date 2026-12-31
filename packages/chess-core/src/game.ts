import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import {
  computeStatus,
  evaluateDrawPolicy as evaluateDrawPolicyCore,
  uciToMove,
  type DrawPolicyKind,
  type DrawPolicyResult,
  type RuleStatus,
} from "./rules";

export type { DrawPolicyKind, DrawPolicyResult };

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
//
// applyUci (below) re-derives its clone from `chess.fen()` on every call, so
// chess.js's own in-instance move history never accumulates across separate
// applyUci calls. `initialFen` + `moves` are carried forward here instead,
// independent of chess.js's internals, so repetition/draw-policy checks
// spanning several applyUci calls (not just one big replay) still see the
// full history (R-021 A5b-1, v1.4.1).
interface GameState {
  chess: Chess;
  initialFen: string;
  moves: string[];
}

const stateOf = new WeakMap<Game, GameState>();

function stateOfGame(game: Game): GameState {
  const state = stateOf.get(game);
  if (!state) throw new Error("Game: missing internal chess.js instance");
  return state;
}

function rawChess(game: Game): Chess {
  return stateOfGame(game).chess;
}

export class Game {
  constructor(
    chess: Chess,
    initialFen: string = chess.fen(),
    moves: string[] = [],
  ) {
    stateOf.set(this, { chess, initialFen, moves });
  }

  get fen(): string {
    return rawChess(this).fen();
  }

  get turn(): Color {
    return rawChess(this).turn();
  }

  // UCI moves applied since this Game's initial position (see GameState
  // comment above) -- not chess.js's own history, which applyUci resets.
  // Returns a copy: the internal array must stay unreachable from outside
  // so a caller can never mutate this Game's history in place.
  get moves(): readonly string[] {
    return [...stateOfGame(this).moves];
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

  const state = stateOfGame(game);
  const clone = new Chess(chess.fen());
  try {
    clone.move(move);
    return {
      ok: true,
      game: new Game(clone, state.initialFen, [...state.moves, uci]),
    };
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

// Accepts a plain (fen, moves) pair or a live Game -- never a RuleCase (see
// F3): RuleCase is a fixture-runner/test concern, not a production-API one.
// The Game branch replays from the Game's own carried-forward initialFen +
// moves (not chess.js's internal history, which applyUci resets on every
// call), so repetition reached across several separate applyUci calls is
// still detected correctly.
export function evaluateDrawPolicy(
  input: { fen: string; moves: readonly string[] } | Game,
  policy: DrawPolicyKind,
): DrawPolicyResult {
  if (input instanceof Game) {
    const state = stateOfGame(input);
    return evaluateDrawPolicyCore(state.initialFen, state.moves, policy);
  }
  return evaluateDrawPolicyCore(input.fen, input.moves, policy);
}
