import { describe, expect, it } from "vitest";
import {
  applyUci,
  createGame,
  isSquareAttacked,
  legalMoves,
  status,
} from "./index";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("createGame", () => {
  it("wraps a valid FEN", () => {
    const result = createGame(START_FEN);
    expect(result.ok).toBe(true);
  });

  it("defaults to the standard start position", () => {
    const result = createGame();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.game.fen).toBe(START_FEN);
  });

  // AC3: a FEN missing a king must fail with a typed InvalidFen error, not
  // a thrown/uncaught crash.
  it("returns a typed InvalidFen error for a FEN missing a king", () => {
    const result = createGame("8/8/8/8/8/8/8/8 w - - 0 1");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("invalid-fen");
      expect(result.error.reason).toMatch(/king/i);
    }
  });
});

describe("applyUci", () => {
  it("applies a legal move and returns a new game", () => {
    const { game } = createGame(START_FEN) as {
      ok: true;
      game: import("./game").Game;
    };
    const result = applyUci(game, "e2e4");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.game.fen).toBe(
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
      );
    }
    // AC2: original game is left unchanged.
    expect(game.fen).toBe(START_FEN);
  });

  // AC2: an invalid UCI move returns a typed error and leaves state unchanged.
  it("returns a typed InvalidMove error for an illegal move, leaving state unchanged", () => {
    const { game } = createGame(START_FEN) as {
      ok: true;
      game: import("./game").Game;
    };
    const result = applyUci(game, "h1e1");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe("invalid-move");
    expect(game.fen).toBe(START_FEN);
  });
});

describe("legalMoves", () => {
  it("lists legal moves for a square from the start position", () => {
    const { game } = createGame(START_FEN) as {
      ok: true;
      game: import("./game").Game;
    };
    const moves = legalMoves(game, "e2");
    expect(moves.map((m) => m.to).sort()).toEqual(["e3", "e4"]);
  });
});

describe("status", () => {
  it("reports checkmate (fool's mate)", () => {
    const { game } = createGame(START_FEN) as {
      ok: true;
      game: import("./game").Game;
    };
    const moves = ["f2f3", "e7e5", "g2g4", "d8h4"];
    let current = game;
    for (const uci of moves) {
      const result = applyUci(current, uci);
      if (!result.ok) throw new Error(`unexpected illegal move: ${uci}`);
      current = result.game;
    }
    expect(status(current)).toBe("checkmate");
  });
});

describe("isSquareAttacked", () => {
  it("detects an attacked square from the start position", () => {
    const { game } = createGame(START_FEN) as {
      ok: true;
      game: import("./game").Game;
    };
    expect(isSquareAttacked(game, "e4", "w")).toBe(false);
    expect(isSquareAttacked(game, "a6", "b")).toBe(true);
  });
});
