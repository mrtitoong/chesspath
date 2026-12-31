import { Chess } from "chess.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Test-only fixture loader (TDD §3): chess-core's shipped package must stay
// pure for the web client, so this file lives under src/__tests__ and is
// excluded from the package build (see packages/chess-core/tsconfig.json).
//
// perft-cpw.json / perft-external.json: each entry's `source`/`license`
// fields record where the position came from (A5b-2, per Khoa's review
// comment on PR #74 -- positions live in a shared data file now, no longer
// a regex-counted hardcoded array). chess.js 1.4.0 ships a native
// Chess#perft(depth) move-counter, so this exercises chess.js's own move
// generator directly rather than reimplementing perft.
interface PerftPosition {
  id: string;
  fen: string;
  // index d (1-based) = node count at depth d; index 0 is unused.
  nodesByDepth: number[];
  source?: string;
  license?: string;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(__dirname, "../../../../tests/fixtures/rules");

function loadPerftPositions(file: string): PerftPosition[] {
  return JSON.parse(
    readFileSync(join(FIXTURES_DIR, file), "utf-8"),
  ) as PerftPosition[];
}

function runPerftSuite(label: string, positions: PerftPosition[]) {
  describe(label, () => {
    for (const pos of positions) {
      const maxDepth = pos.nodesByDepth.length - 1;
      it(`${pos.id} matches published node counts up to depth ${maxDepth}`, () => {
        const chess = new Chess(pos.fen);
        for (let depth = 1; depth <= maxDepth; depth++) {
          expect(chess.perft(depth)).toBe(pos.nodesByDepth[depth]);
        }
      });
    }
  });
}

runPerftSuite(
  "perft (R-021/A4, CPW standard positions)",
  loadPerftPositions("perft-cpw.json"),
);
runPerftSuite(
  "perft (R-021/A5b-2, external positions)",
  loadPerftPositions("perft-external.json"),
);
