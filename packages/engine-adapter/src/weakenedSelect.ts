import type { MultiPvCandidate } from "./index";

/**
 * Mức 1-4 "làm yếu" config (B3a, backlog + data/schemas/ai-level.schema.json).
 * Every tunable lives here (loaded from data/ai-levels.json), never hard-coded.
 */
export interface WeakenedLevelConfig {
  depth: number;
  multiPv: number;
  temperature: number;
  blunderProbability: number;
  rngSeed: number;
}

/** mulberry32: tiny, dependency-free, seeded PRNG (same seed -> same stream). */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Derives a per-ply seed from one per-game seed (B3a, PR #34 review item 2, Khoa):
 * selectWeakenedMove()'s first rng() draw is the blunder-probability roll, so calling
 * it with the same `seed` on every ply of a game would make that roll identical every
 * time (every move blunders, or none ever does). Callers must pass moveSeed(gameSeed,
 * ply) - never a constant gameSeed - as selectWeakenedMove()'s seed argument, one call
 * per ply. Same (gameSeed, ply) always derives the same per-ply seed (murmur3-style
 * finalizer mix, not a plain sum, so adjacent plies don't produce correlated seeds).
 */
export function moveSeed(gameSeed: number, ply: number): number {
  let h = (gameSeed ^ ply) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** UCI "score cp"/"score mate" for the side to move, as one comparable number (higher = better). */
function candidateValue(candidate: MultiPvCandidate): number {
  if (candidate.mate !== undefined) {
    // A shorter mate for us is better than a longer one; being mated is worse
    // than any cp score, a mate for us is better than any cp score.
    return candidate.mate > 0
      ? 100_000 - candidate.mate
      : -100_000 - candidate.mate;
  }
  return candidate.scoreCp ?? 0;
}

/**
 * Picks one move among go({multipv})'s N candidates (B3a):
 * - with probability `blunderProbability`, takes the worst-ranked candidate
 *   (proposed stand-in for "missed a hanging piece" - true hanging-piece
 *   detection needs board analysis MultiPV scores alone don't give us; see
 *   data/schemas/ai-level.schema.json $comment and the PR description).
 * - otherwise softmax-samples among all N candidates by score/temperature,
 *   with scores converted from centipawns to pawns before dividing by
 *   temperature (PR #34 review item 1, Khoa: dividing raw centipawns by a
 *   ~1-sized temperature made softmax deterministic - e.g. a 15cp gap with
 *   temperature=1.2 gave the runner-up a weight of exp(-12.5) =~ 4e-6).
 *   temperature is therefore in pawn units: see $comment on
 *   data/schemas/ai-level.schema.json's weakened.temperature field.
 *
 * Pure and seeded: same (candidates, config, seed) always returns the same
 * move (AC: fixed seed -> same position run twice -> same move). Callers
 * driving a real game must pass moveSeed(gameSeed, ply), not one constant
 * seed for the whole game (see moveSeed's JSDoc above).
 *
 * `candidates` must all come from the same search (one GoResult.multipv
 * array from a single go()/bestmove cycle) - comparing scoreCp/mate across
 * different depths would not be a meaningful ranking (PR #34 review,
 * non-blocking item, Khoa).
 */
export function selectWeakenedMove(
  candidates: MultiPvCandidate[],
  config: WeakenedLevelConfig,
  seed: number,
): string {
  if (candidates.length === 0) {
    throw new Error("selectWeakenedMove() requires at least one candidate");
  }
  const rng = createSeededRng(seed);
  const byRank = [...candidates].sort((a, b) => a.multipv - b.multipv);

  if (rng() < config.blunderProbability) {
    return byRank[byRank.length - 1].move;
  }

  const values = byRank.map(candidateValue);
  const max = Math.max(...values);
  const weights = values.map((v) =>
    Math.exp((v - max) / 100 / config.temperature),
  );
  const total = weights.reduce((sum, w) => sum + w, 0);
  const roll = rng() * total;
  let cumulative = 0;
  for (let i = 0; i < byRank.length; i += 1) {
    cumulative += weights[i];
    if (roll < cumulative) {
      return byRank[i].move;
    }
  }
  return byRank[byRank.length - 1].move; // floating-point edge case: roll === total
}
