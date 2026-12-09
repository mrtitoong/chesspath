import { describe, expect, it } from "vitest";
import {
  FIXTURE_BUG_IDS,
  KNOWN_GAP_IDS,
  buildChess,
  computeStatus,
  evaluateTimeoutResult,
  evaluateTournamentDraw,
  loadRuleCases,
} from "./rule-runner";

describe("rule-case runner (R-021, TDD v1.3 S14.1.1) - legal-moves", () => {
  for (const ruleCase of loadRuleCases("legal-moves")) {
    const bugReason = FIXTURE_BUG_IDS[ruleCase.id];
    const runner = () => {
      const chess = buildChess(ruleCase);
      const { from, accepted, rejected } = ruleCase.expect.legalMoves!;
      const actual = chess
        .moves({ square: from as never, verbose: true })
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
      // FIXTURE_BUG_IDS in rule-runner.ts for the exact mismatch.
      it.skip(`${ruleCase.id} (suspected fixture bug: ${bugReason})`, runner);
    } else {
      it(ruleCase.id, runner);
    }
  }
});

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

  // Known gaps, see rule-runner.ts KNOWN_GAP_IDS doc comment:
  // - 3 fortress cases (Khoa, A5a scope decision): chess.js's
  //   isInsufficientMaterial() cannot see a locked-pawn fortress.
  // - dp-bishops-one-each-not-dead: contradicts sibling fixture
  //   dp-bishops-same-color on the identical material/complex
  //   configuration; flagged for Minh/Hà, not assumed to be an engine bug.
  // it.fails keeps each of these red the day its root cause is resolved and
  // the assertion starts passing for a reason nobody reviewed.
  for (const ruleCase of knownGapCases) {
    it.fails(`${ruleCase.id} (known gap, see KNOWN_GAP_IDS)`, () => {
      const chess = buildChess(ruleCase);
      expect(computeStatus(chess)).toBe(ruleCase.expect.status);
    });
  }

  it("known-gap list matches exactly the 4 flagged dead-position cases", () => {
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
        expect(state.automaticDraw).toBe(true);
      }
    });
  }
});

describe("rule-case runner - coverage", () => {
  it("covers all 98 of Ha's rule cases (88 matched + 4 known-gap + 6 suspected fixture bugs, see HANDOFF)", () => {
    const groups = [
      "legal-moves",
      "stalemate",
      "checkmate",
      "dead-position",
      "article-6-9",
      "draw-tournament",
    ] as const;
    const total = groups.reduce((sum, g) => sum + loadRuleCases(g).length, 0);
    expect(total).toBe(98);
    expect(KNOWN_GAP_IDS.size).toBe(4);
    expect(Object.keys(FIXTURE_BUG_IDS).length).toBe(6);
  });
});
