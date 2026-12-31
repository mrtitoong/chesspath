import type { Square } from "chess.js";
import { describe, expect, it } from "vitest";
import {
  buildChess,
  computeStatus,
  evaluateDrawPolicy,
  evaluateTimeoutResult,
  evaluateTournamentDraw,
} from "../rules";
import { FIXTURE_BUG_IDS, KNOWN_GAP_IDS, loadRuleCases } from "./rule-fixtures";

describe("rule-case runner (R-021, TDD v1.3 S14.1.1) - legal-moves", () => {
  for (const ruleCase of loadRuleCases("legal-moves")) {
    const bugReason = FIXTURE_BUG_IDS[ruleCase.id];
    const runner = () => {
      const chess = buildChess(ruleCase);
      const { from, accepted, rejected } = ruleCase.expect.legalMoves!;
      const actual = chess
        .moves({ square: from as Square, verbose: true })
        .map((m) => m.to)
        .sort();

      if (accepted) {
        expect(actual).toEqual([...accepted].sort());
      }
      if (rejected) {
        for (const square of rejected) {
          expect(actual).not.toContain(square);
        }
      }
      if (ruleCase.expect.status) {
        expect(computeStatus(chess)).toBe(ruleCase.expect.status);
      }
    };

    if (bugReason) {
      // Suspected fixture bug, reported to Minh/Hà, not edited here. See
      // FIXTURE_BUG_IDS in rule-fixtures.ts for the exact mismatch.
      it.skip(`${ruleCase.id} (suspected fixture bug: ${bugReason})`, runner);
    } else {
      it(ruleCase.id, runner);
    }
  }
});

// Shared by castling/en-passant/promotion: unlike "legal-moves", a promotion
// move can offer 4 destinations-with-the-same-square (one per q/r/b/n
// choice), so `.to` is deduped here before comparing against the fixture's
// accepted/rejected squares.
const PROMOTION_PIECES = ["q", "r", "b", "n"].sort();

function runLegalMovesCase(group: "castling" | "en-passant" | "promotion") {
  describe(`rule-case runner - ${group}`, () => {
    for (const ruleCase of loadRuleCases(group)) {
      it(ruleCase.id, () => {
        const chess = buildChess(ruleCase);
        const { from, accepted, rejected } = ruleCase.expect.legalMoves!;
        const rawMoves = chess.moves({ square: from as Square, verbose: true });
        const actual = [...new Set(rawMoves.map((m) => m.to))].sort();

        if (accepted) {
          expect(actual).toEqual([...accepted].sort());

          // Deduping by `.to` (above) hides whether all 4 underpromotion
          // choices are actually offered; verify that separately here so a
          // regression that silently drops q/r/b/n choices still fails.
          if (group === "promotion") {
            for (const square of accepted) {
              const promotions = rawMoves
                .filter((m) => m.to === square)
                .map((m) => m.promotion)
                .sort();
              expect(promotions).toEqual(PROMOTION_PIECES);
            }
          }
        }
        if (rejected) {
          for (const square of rejected) {
            expect(actual).not.toContain(square);
          }
        }
      });
    }
  });
}

runLegalMovesCase("castling");
runLegalMovesCase("en-passant");
runLegalMovesCase("promotion");

describe("rule-case runner - stalemate", () => {
  for (const ruleCase of loadRuleCases("stalemate")) {
    it(ruleCase.id, () => {
      const chess = buildChess(ruleCase);
      expect(computeStatus(chess)).toBe(ruleCase.expect.status);
    });
  }
});

describe("rule-case runner - checkmate", () => {
  for (const ruleCase of loadRuleCases("checkmate")) {
    const bugReason = FIXTURE_BUG_IDS[ruleCase.id];
    const runner = () => {
      const chess = buildChess(ruleCase);
      expect(computeStatus(chess)).toBe(ruleCase.expect.status);
    };

    if (bugReason) {
      it.skip(`${ruleCase.id} (suspected fixture bug: ${bugReason})`, runner);
    } else {
      it(ruleCase.id, runner);
    }
  }
});

describe("rule-case runner - dead-position", () => {
  const cases = loadRuleCases("dead-position");
  const knownGapCases = cases.filter((c) => KNOWN_GAP_IDS.has(c.id));
  const coveredCases = cases.filter((c) => !KNOWN_GAP_IDS.has(c.id));

  for (const ruleCase of coveredCases) {
    it(ruleCase.id, () => {
      const chess = buildChess(ruleCase);
      expect(computeStatus(chess)).toBe(ruleCase.expect.status);
    });
  }

  // Known gaps, see rule-fixtures.ts KNOWN_GAP_IDS doc comment: 3 staggered
  // pawn-wall cases (A5a scope decision, F4a fixture fix) where chess.js's
  // isInsufficientMaterial() cannot see a locked-pawn-wall dead position.
  // it.fails keeps each of these red the day its root cause is resolved and
  // the assertion starts passing for a reason nobody reviewed.
  for (const ruleCase of knownGapCases) {
    it.fails(`${ruleCase.id} (known gap, see KNOWN_GAP_IDS)`, () => {
      const chess = buildChess(ruleCase);
      expect(computeStatus(chess)).toBe(ruleCase.expect.status);
    });
  }

  it("known-gap list matches exactly the 3 flagged pawn-wall cases", () => {
    expect(knownGapCases.map((c) => c.id).sort()).toEqual(
      [...KNOWN_GAP_IDS].sort(),
    );
  });
});

describe("rule-case runner - article-6-9", () => {
  for (const ruleCase of loadRuleCases("article-6-9")) {
    it(ruleCase.id, () => {
      const chess = buildChess(ruleCase);
      const timeoutColor = ruleCase.flags!.timeout!;
      expect(evaluateTimeoutResult(chess, timeoutColor)).toBe(
        ruleCase.expect.result,
      );
    });
  }
});

describe("rule-case runner - draw-tournament", () => {
  for (const ruleCase of loadRuleCases("draw-tournament")) {
    it(ruleCase.id, () => {
      const state = evaluateTournamentDraw(ruleCase);
      if (ruleCase.expect.canClaimDraw !== undefined) {
        expect(state.canClaimDraw).toBe(ruleCase.expect.canClaimDraw);
      }
      if (ruleCase.expect.result !== undefined) {
        expect(state.automaticDraw ? "1/2-1/2" : "*").toBe(
          ruleCase.expect.result,
        );
      }
    });
  }
});

describe("rule-case runner - draw-casual", () => {
  for (const ruleCase of loadRuleCases("draw-casual")) {
    it(ruleCase.id, () => {
      const state = evaluateDrawPolicy(
        ruleCase.fen,
        ruleCase.moves ?? [],
        "casual",
      );
      const expected = ruleCase.expect.result;
      if (expected === "1/2-1/2") {
        expect(state.isDraw).toBe(true);
      } else if (expected === "*") {
        expect(state.isDraw).toBe(false);
      } else if (expected === "1-0" || expected === "0-1") {
        // Checkmate overrides the draw threshold (FIDE 9.6.2 principle):
        // DrawPolicy must report isDraw=false, and the decisive winner
        // comes from the underlying chess engine, not from DrawPolicy.
        expect(state.isDraw).toBe(false);
        const chess = buildChess(ruleCase);
        expect(chess.isCheckmate()).toBe(true);
        expect(chess.turn() === "w" ? "0-1" : "1-0").toBe(expected);
      }
    });
  }
});

describe("rule-case runner - coverage", () => {
  it("covers all 170 rule cases (106 from Ha's PR6 + 58 from A5a: castling/en-passant/promotion + 6 from A5b-1: draw-casual)", () => {
    const groups = [
      "legal-moves",
      "castling",
      "en-passant",
      "promotion",
      "stalemate",
      "checkmate",
      "dead-position",
      "article-6-9",
      "draw-tournament",
      "draw-casual",
    ] as const;
    const total = groups.reduce((sum, g) => sum + loadRuleCases(g).length, 0);
    expect(total).toBe(170);
    expect(KNOWN_GAP_IDS.size).toBe(3);
    expect(Object.keys(FIXTURE_BUG_IDS).length).toBe(0);
  });
});
