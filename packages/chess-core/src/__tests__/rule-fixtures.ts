import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { RuleCase, RuleGroup } from "../rules";

// Test-only fixture loader (TDD §3): chess-core's shipped package must stay
// pure for the web client, so this file lives under src/__tests__ and is
// excluded from the package build (see packages/chess-core/tsconfig.json).

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(__dirname, "../../../../tests/fixtures/rules");

const FIXTURE_FILES: Record<RuleGroup, string> = {
  "legal-moves": "legal-moves.json",
  stalemate: "stalemate.json",
  checkmate: "checkmate.json",
  "dead-position": "dead-position.json",
  "article-6-9": "article-6-9.json",
  "draw-tournament": "draw-tournament.json",
};

export function loadRuleCases(group: RuleGroup): RuleCase[] {
  const path = join(FIXTURES_DIR, FIXTURE_FILES[group]);
  return JSON.parse(readFileSync(path, "utf-8")) as RuleCase[];
}

// A5a/R-021 scope decision (Khoa, TD, 2026-12-09): fortress / locked-pawn dead
// positions are not detectable by chess.js's isInsufficientMaterial() and a
// correct search-based detector doesn't fit this <=1 day card. Tracked as a
// known gap, run with it.fails, and excluded from the pass count. Follow-up
// card: R-021-FOLLOWUP-fortress-detection (Khoa, A5a scope decision).
//
// dp-bishops-one-each-not-dead was removed from this set after Hà's
// 2026-12-09 fixture fix (bishop moved d2 -> e2 so the pair is opposite
// complex, matching the sibling fixture's same-complex/dead-position
// contrast); it now passes as a regular covered case.
export const KNOWN_GAP_IDS = new Set<string>([
  "dp-fortress-blocked-pawns-bishop",
  "dp-fortress-blocked-pawns-knight",
  "dp-fortress-all-pawns-locked",
]);

// Suspected fixture bugs from the original PR, all resolved by Hà's
// 2026-12-09 fixture fixes to tests/fixtures/rules/legal-moves.json and
// checkmate.json (see review-7-fixture-cases-PR6.md). Kept as an exported,
// empty record so the coverage test below still enforces "0 skipped cases"
// instead of silently losing that guarantee.
export const FIXTURE_BUG_IDS: Record<string, string> = {};
