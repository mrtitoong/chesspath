import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as chessCore from "./index";
import {
  applyUci,
  createGame,
  evaluateDrawPolicy,
  isSquareAttacked,
  legalMoves,
  status,
  type Game,
} from "./index";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

// Khoa PR#7 review, item 5 (non-blocking): replaces the repeated
// `as { ok: true; game: ... }` casts with one throwing helper.
function mustCreate(fen?: string): Game {
  const result = createGame(fen);
  if (!result.ok) {
    throw new Error(
      `mustCreate: unexpected invalid-fen: ${result.error.reason}`,
    );
  }
  return result.game;
}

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
    const game = mustCreate(START_FEN);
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
    const game = mustCreate(START_FEN);
    const result = applyUci(game, "h1e1");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe("invalid-move");
    expect(game.fen).toBe(START_FEN);
  });

  // Khoa PR#7 review, item 1: chess.js silently ignores an extraneous or
  // wrong promotion character when the move itself isn't a promotion, so
  // these must be rejected before/independent of chess.js's own .move().
  it.each([
    ["e2e4x", "not a UCI shape (x is not a promotion letter)"],
    ["e2e4q", "e2-e4 is not a promotion, so the trailing q must be rejected"],
    ["e2", "missing the destination square"],
    ["", "empty string"],
    ["e7e8k", "k is not a valid promotion letter"],
  ])("rejects malformed/invalid UCI %s (%s)", (uci) => {
    const game = mustCreate(START_FEN);
    const result = applyUci(game, uci);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe("invalid-move");
    expect(game.fen).toBe(START_FEN);
  });

  it("accepts a real promotion with a valid promotion letter", () => {
    // White pawn on a7, one push from promoting (a8 is empty).
    const game = mustCreate("8/P7/8/8/8/8/8/k6K w - - 0 1");
    const result = applyUci(game, "a7a8q");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.game.fen).toMatch(/^Q7/);
  });

  // R-021/A5a: a genuine promotion move with no trailing piece letter is not
  // a valid UCI move (which piece to become is required, not optional), and
  // must be rejected rather than silently defaulting to a queen.
  it("rejects a promotion move with a missing promotion letter", () => {
    const game = mustCreate("8/P7/8/8/8/8/8/k6K w - - 0 1");
    const result = applyUci(game, "a7a8");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe("invalid-move");
    expect(game.fen).toBe("8/P7/8/8/8/8/8/k6K w - - 0 1");
  });
});

describe("legalMoves", () => {
  it("lists legal moves for a square from the start position", () => {
    const game = mustCreate(START_FEN);
    const moves = legalMoves(game, "e2");
    expect(moves.map((m) => m.to).sort()).toEqual(["e3", "e4"]);
  });
});

describe("status", () => {
  it("reports checkmate (fool's mate)", () => {
    const game = mustCreate(START_FEN);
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
    const game = mustCreate(START_FEN);
    expect(isSquareAttacked(game, "e4", "w")).toBe(false);
    expect(isSquareAttacked(game, "a6", "b")).toBe(true);
  });
});

describe("evaluateDrawPolicy", () => {
  it("accepts a plain (fen, moves) pair", () => {
    // Rooks added (CHANGES_REQUESTED on #74): bare K-vs-K is now an
    // automatic Article 5.2.2 dead-position draw (see below), which would
    // make this smoke test's isDraw:false expectation wrong for an
    // unrelated reason.
    const state = evaluateDrawPolicy(
      { fen: "r3k3/8/8/8/8/8/8/R3K3 w - - 0 1", moves: [] },
      "casual",
    );
    expect(state).toEqual({
      repetitionCount: 1,
      halfmoveClock: 0,
      canClaimDraw: false,
      isDraw: false,
    });
  });

  // R-021 A5b-1 v1.4.1: applyUci rebuilds its Chess clone from a FEN string
  // on every call, so chess.js's own move history can never accumulate --
  // Game must carry its own history forward instead, independent of that,
  // so a 3-fold repetition reached via several SEPARATE applyUci calls (not
  // one big batch of .moves()) is still detected correctly when evaluating
  // the resulting Game directly.
  it("detects 3-fold repetition reached via separate applyUci calls, given a Game", () => {
    const shuffle = [
      "e1d1",
      "e8d8",
      "d1e1",
      "d8e8",
      "e1d1",
      "e8d8",
      "d1e1",
      "d8e8",
    ];
    // Rooks added (CHANGES_REQUESTED on #74): bare K-vs-K is now an
    // automatic Article 5.2.2 dead-position draw, which would force
    // isDraw:true under fide too and defeat the point of this test.
    let current = mustCreate("r3k3/8/8/8/8/8/8/R3K3 w - - 0 1");
    for (const uci of shuffle) {
      const result = applyUci(current, uci);
      if (!result.ok) throw new Error(`unexpected illegal move: ${uci}`);
      current = result.game;
    }

    expect(evaluateDrawPolicy(current, "casual").isDraw).toBe(true);
    expect(evaluateDrawPolicy(current, "fide").canClaimDraw).toBe(true);
    expect(evaluateDrawPolicy(current, "fide").isDraw).toBe(false);
  });

  // Khoa review on #74 (blocker): these five pin down the exact fide
  // thresholds (5-fold / 75-move i.e. 150 half-moves) so a future change to
  // the 3/5 or 100/150 constants in evaluateDrawPolicy fails a test instead
  // of silently shipping. Every FEN/move sequence below was replayed
  // through chess.js directly to confirm the resulting repetitionCount /
  // halfmoveClock / isCheckmate before being hardcoded as an expectation.
  const ROOK_KINGS_FEN = "r3k3/8/8/8/8/8/8/R3K3 w - - 0 1";
  const shuffleRoundTrips = (n: number) =>
    Array.from({ length: n }, () => ["e1d1", "e8d8", "d1e1", "d8e8"]).flat();

  it("(a) fide: 4-fold repetition is claimable but not yet an automatic draw", () => {
    const state = evaluateDrawPolicy(
      { fen: ROOK_KINGS_FEN, moves: shuffleRoundTrips(3) },
      "fide",
    );
    expect(state.repetitionCount).toBe(4);
    expect(state.isDraw).toBe(false);
    expect(state.canClaimDraw).toBe(true);
  });

  it("(b) fide: 5-fold repetition is an automatic draw", () => {
    const state = evaluateDrawPolicy(
      { fen: ROOK_KINGS_FEN, moves: shuffleRoundTrips(4) },
      "fide",
    );
    expect(state.repetitionCount).toBe(5);
    expect(state.isDraw).toBe(true);
  });

  it("(c) fide: halfmove clock reaching 100 is claimable but not yet an automatic draw", () => {
    const before = evaluateDrawPolicy(
      { fen: "r3k3/8/8/8/8/8/8/R3K3 w - - 99 50", moves: [] },
      "fide",
    );
    expect(before.halfmoveClock).toBe(99);
    expect(before.canClaimDraw).toBe(false);

    const at = evaluateDrawPolicy(
      { fen: "r3k3/8/8/8/8/8/8/R3K3 w - - 99 50", moves: ["e1d1"] },
      "fide",
    );
    expect(at.halfmoveClock).toBe(100);
    expect(at.canClaimDraw).toBe(true);
    expect(at.isDraw).toBe(false);
  });

  it("(d) fide: halfmove clock reaching 150 is an automatic draw", () => {
    const state = evaluateDrawPolicy(
      { fen: "r3k3/8/8/8/8/8/8/R3K3 w - - 149 50", moves: ["e1d1"] },
      "fide",
    );
    expect(state.halfmoveClock).toBe(150);
    expect(state.isDraw).toBe(true);
  });

  it("(e) fide: checkmate delivered exactly at halfmove 150 is not counted as a draw", () => {
    const state = evaluateDrawPolicy(
      {
        fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 149 90",
        moves: ["d1d8"],
      },
      "fide",
    );
    expect(state.halfmoveClock).toBe(150);
    expect(state.isDraw).toBe(false);
    expect(state.canClaimDraw).toBe(false);
  });
});

describe("Game encapsulation (Khoa PR#7 review, item 2)", () => {
  it("does not export the Game class as a value from index.ts", () => {
    expect(Object.prototype.hasOwnProperty.call(chessCore, "Game")).toBe(false);
  });

  it("does not expose chess.js's Chess type in the built declaration file", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const distIndexDts = resolve(here, "../dist/index.d.ts");
    let declaration: string;
    try {
      declaration = readFileSync(distIndexDts, "utf8");
    } catch {
      throw new Error(
        `${distIndexDts} not found -- run "pnpm run typecheck" or "pnpm run build" for chess-core first`,
      );
    }
    expect(declaration).not.toMatch(/\bChess\b/);
  });
});
