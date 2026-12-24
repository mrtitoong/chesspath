import { describe, expect, it } from "vitest";
import {
  EngineAdapter,
  type EngineWorker,
  type MultiPvCandidate,
} from "./index";
import {
  createSeededRng,
  moveSeed,
  selectWeakenedMove,
  type WeakenedLevelConfig,
} from "./weakenedSelect";
import aiLevels from "../../../data/ai-levels.json";

const LEVEL_1 = (
  aiLevels as Array<{ id: string; weakened: WeakenedLevelConfig }>
).find((level) => level.id === "ai-level-1")!.weakened;

const FIXED_CANDIDATES: MultiPvCandidate[] = [
  { multipv: 1, move: "e2e4", scoreCp: 60 },
  { multipv: 2, move: "d2d4", scoreCp: 45 },
  { multipv: 3, move: "g1f3", scoreCp: 20 },
  { multipv: 4, move: "b1c3", scoreCp: -10 },
];

describe("selectWeakenedMove (B3a, pure selector)", () => {
  // AC1: Given seed co dinh, When chay 2 lan cung the, Then cung nuoc.
  it("returns the same move for the same candidates/config/seed across repeated calls", () => {
    const first = selectWeakenedMove(FIXED_CANDIDATES, LEVEL_1, 12345);
    const second = selectWeakenedMove(FIXED_CANDIDATES, LEVEL_1, 12345);

    expect(second).toBe(first);
  });

  it("can return different moves for different seeds (not degenerate)", () => {
    const moves = new Set(
      Array.from({ length: 50 }, (_, i) =>
        selectWeakenedMove(FIXED_CANDIDATES, LEVEL_1, i),
      ),
    );

    expect(moves.size).toBeGreaterThan(1);
  });

  // AC2: Given sua tham so trong JSON, Then hanh vi doi ma khong sua code.
  it("changes behavior purely from config values (no code change needed)", () => {
    const seed = 777;
    const alwaysBlunder: WeakenedLevelConfig = {
      ...LEVEL_1,
      blunderProbability: 1,
    };
    const neverBlunder: WeakenedLevelConfig = {
      ...LEVEL_1,
      blunderProbability: 0,
      temperature: 0.01, // near-greedy: picks the best-scoring candidate
    };

    expect(selectWeakenedMove(FIXED_CANDIDATES, alwaysBlunder, seed)).toBe(
      "b1c3", // worst-ranked of the 4 candidates
    );
    expect(selectWeakenedMove(FIXED_CANDIDATES, neverBlunder, seed)).toBe(
      "e2e4", // best-scoring candidate
    );
  });

  // AC3: Given muc 1, Then moi nuoc tra ve hop le (1.000 the ngau nhien).
  it("always returns one of the given candidates' moves, across 1000 random candidate sets", () => {
    const rng = createSeededRng(999);
    for (let trial = 0; trial < 1000; trial += 1) {
      const n = 4 + Math.floor(rng() * 5); // 4..8, matches ai-level.schema.json's multiPv range
      const candidates: MultiPvCandidate[] = Array.from(
        { length: n },
        (_, i) => ({
          multipv: i + 1,
          move: `m${trial}-${i}`,
          scoreCp: Math.round((rng() - 0.5) * 2000),
        }),
      );
      const config: WeakenedLevelConfig = {
        ...LEVEL_1,
        rngSeed: trial,
      };

      const move = selectWeakenedMove(candidates, config, trial);

      expect(candidates.map((c) => c.move)).toContain(move);
    }
  });

  it("throws instead of returning an invalid move when given zero candidates", () => {
    expect(() => selectWeakenedMove([], LEVEL_1, 1)).toThrow(
      /at least one candidate/,
    );
  });

  // PR #34 review item 1 (Khoa): with the temperature unit fixed (pawn, not raw
  // centipawn), softmax must give every top-3 candidate a real chance, not just
  // rank 1 - across >=1000 seeds, with blunderProbability=0 so only softmax acts.
  it("gives ranks 1-3 a real (non-degenerate) share of selections over 1000 seeds, with rank 1 still most frequent", () => {
    const noBlunder: WeakenedLevelConfig = {
      ...LEVEL_1,
      blunderProbability: 0,
    };
    const counts = new Map<string, number>();
    const trials = 1000;
    for (let seed = 0; seed < trials; seed += 1) {
      const move = selectWeakenedMove(FIXED_CANDIDATES, noBlunder, seed);
      counts.set(move, (counts.get(move) ?? 0) + 1);
    }
    const MIN_SHARE = 0.03;
    for (const rank of ["e2e4", "d2d4", "g1f3"]) {
      expect((counts.get(rank) ?? 0) / trials).toBeGreaterThan(MIN_SHARE);
    }
    const rank1Count = counts.get("e2e4") ?? 0;
    for (const [move, count] of counts) {
      if (move !== "e2e4") {
        expect(rank1Count).toBeGreaterThan(count);
      }
    }
  });
});

describe("moveSeed (B3a, PR #34 review item 2)", () => {
  it("derives a different seed per ply from one game seed", () => {
    const seeds = new Set(
      Array.from({ length: 20 }, (_, ply) => moveSeed(42, ply)),
    );
    expect(seeds.size).toBe(20);
  });

  it("produces a reasonable (non-0%/non-100%) blunder rate across 100 plies of one game, and replays identically for the same gameSeed", () => {
    const config: WeakenedLevelConfig = { ...LEVEL_1, blunderProbability: 0.3 };
    const playGame = (gameSeed: number) =>
      Array.from({ length: 100 }, (_, ply) =>
        selectWeakenedMove(FIXED_CANDIDATES, config, moveSeed(gameSeed, ply)),
      );

    const moves = playGame(2026);
    const blunderCount = moves.filter((m) => m === "b1c3").length;
    expect(blunderCount).toBeGreaterThan(0);
    expect(blunderCount).toBeLessThan(100);

    expect(playGame(2026)).toEqual(moves);
  });
});

// Mock-engine integration (backlog B3a: "unit test voi engine mock tra MultiPV co dinh"):
// a fake Worker stands in for Stockfish and emits a fixed MultiPV line set, proving
// the whole go({multipv}) -> GoResult.multipv -> selectWeakenedMove pipeline is wired
// correctly end to end, not just the pure selector in isolation above.
//
// LIMITATION (stated per Minh's brief: "khong duoc thi ghi ro gioi han"): there is no
// integration test against the *real* Stockfish binary here. The real engine only runs
// inside a browser Worker (apps/web/src/engine/stockfishWorkerFactory.ts); this repo's
// CI has no harness that drives a real engine search from a Vitest/Node process (the
// existing Playwright smoke test only checks that the app's first screen renders, it
// does not play a move). Wiring selectWeakenedMove() to a live EngineAdapter.go() call
// is deferred to the R-009 "practice game" card, which is where EngineAdapter first
// gets instantiated against the real Worker in the app.
describe("mock-engine integration (fixed MultiPV)", () => {
  function createFakeMultiPvWorker(
    infoLines: string[],
    bestmove: string,
  ): EngineWorker {
    const worker: EngineWorker = {
      postMessage: (command: string) => {
        if (command === "uci") {
          worker.onmessage?.({ data: "uciok" });
        } else if (command === "isready") {
          worker.onmessage?.({ data: "readyok" });
        } else if (command.startsWith("go ")) {
          for (const line of infoLines) {
            worker.onmessage?.({ data: line });
          }
          worker.onmessage?.({ data: `bestmove ${bestmove}` });
        }
      },
      terminate: () => {},
      onmessage: null,
      onerror: null,
    };
    return worker;
  }

  it("selects a move from the real go() result's multipv candidates, deterministically for a fixed seed", async () => {
    const worker = createFakeMultiPvWorker(
      [
        "info depth 1 multipv 1 score cp 60 pv e2e4",
        "info depth 1 multipv 2 score cp 45 pv d2d4",
        "info depth 1 multipv 3 score cp 20 pv g1f3",
        "info depth 1 multipv 4 score cp -10 pv b1c3",
      ],
      "e2e4",
    );
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(10_000);

    const result = await adapter.go({
      depth: LEVEL_1.depth,
      multipv: LEVEL_1.multiPv,
      timeoutMs: 2000,
    });

    expect(result.multipv).toHaveLength(4);
    const moveA = selectWeakenedMove(result.multipv!, LEVEL_1, LEVEL_1.rngSeed);
    const moveB = selectWeakenedMove(result.multipv!, LEVEL_1, LEVEL_1.rngSeed);
    expect(moveA).toBe(moveB);
    expect(result.multipv!.map((c) => c.move)).toContain(moveA);
  });
});
