import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";

// Source: chessprogramming.org "Perft Results" standard 6-position suite --
// https://www.chessprogramming.org/Perft_Results (fetched 2026-12-10).
// Position 1 (start) is checked to depth 5; positions 2-6 to depth 4, per
// the R-021/A4 card scope. TDD §14.1: each position is 1 test case
// regardless of how many depths are asserted within it -- depths are
// additional assertions inside the same case, not separate cases.
//
// chess.js 1.4.0 ships a native Chess#perft(depth) move-counter, so this
// exercises chess.js's own move generator directly rather than
// reimplementing perft.
interface PerftPosition {
  id: string;
  fen: string;
  // index d (1-based) = node count at depth d; index 0 is unused.
  nodesByDepth: number[];
}

const PERFT_POSITIONS: PerftPosition[] = [
  {
    id: "cpw-1-start",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    nodesByDepth: [0, 20, 400, 8902, 197281, 4865609],
  },
  {
    id: "cpw-2-kiwipete",
    fen: "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -",
    nodesByDepth: [0, 48, 2039, 97862, 4085603],
  },
  {
    id: "cpw-3",
    fen: "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1",
    nodesByDepth: [0, 14, 191, 2812, 43238],
  },
  {
    id: "cpw-4",
    fen: "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1",
    nodesByDepth: [0, 6, 264, 9467, 422333],
  },
  {
    id: "cpw-5",
    fen: "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8",
    nodesByDepth: [0, 44, 1486, 62379, 2103487],
  },
  {
    id: "cpw-6",
    fen: "r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10",
    nodesByDepth: [0, 46, 2079, 89890, 3894594],
  },
];

describe("perft (R-021/A4, CPW standard positions)", () => {
  for (const pos of PERFT_POSITIONS) {
    const maxDepth = pos.nodesByDepth.length - 1;
    it(`${pos.id} matches published node counts up to depth ${maxDepth}`, () => {
      const chess = new Chess(pos.fen);
      for (let depth = 1; depth <= maxDepth; depth++) {
        expect(chess.perft(depth)).toBe(pos.nodesByDepth[depth]);
      }
    });
  }
});
