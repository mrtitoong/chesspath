// CI gate (R-021, TDD §14.1 / §14.1.1): counts distinct rule-fixture cases per
// group and checks each against its TDD-mandated minimum, plus the overall
// >=200 target. Usage: node tools/rules-count.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const fixturesDir = path.join(root, "tests", "fixtures", "rules");

// TDD §14.1.1 table: [file, min, perftCap?]. A group whose file doesn't exist
// yet (not landed by this card or a later one) counts as 0, same as an empty
// file would.
const GROUPS = [
  // perft-cpw / perft-external (A5b-2): positions live in shared JSON data
  // files, counted the same structural way as every other group below (no
  // more regex-matching perft.spec.ts's source text).
  { group: "perft-cpw", file: "perft-cpw.json", min: 6 },
  { group: "perft-external", file: "perft-external.json", min: 0, cap: 50 },
  { group: "legal-moves", file: "legal-moves.json", min: 0 },
  { group: "castling", file: "castling.json", min: 15 },
  { group: "en-passant", file: "en-passant.json", min: 10 },
  { group: "promotion", file: "promotion.json", min: 10 },
  { group: "stalemate", file: "stalemate.json", min: 10 },
  { group: "checkmate", file: "checkmate.json", min: 8 },
  { group: "dead-position", file: "dead-position.json", min: 8 },
  { group: "article-6-9", file: "article-6-9.json", min: 8 },
  { group: "draw-casual", file: "draw-casual.json", min: 6 },
  { group: "draw-tournament", file: "draw-tournament.json", min: 6 },
];

const TOTAL_MIN = 200;

function loadCases(file) {
  const fullPath = path.join(fixturesDir, file);
  try {
    return JSON.parse(readFileSync(fullPath, "utf-8"));
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

// "Distinct" per §14.1: differs in the first 4 FEN fields (piece placement,
// side to move, castling rights, en passant square) OR differs in move
// sequence. A case flagged `knownGap` is tracked but not counted (schema:
// "Runner chạy ca này bằng it.fails và loại khỏi rules:count").
function dedupKey(ruleCase) {
  const fenHead = ruleCase.fen.split(" ").slice(0, 4).join(" ");
  const moves = (ruleCase.moves ?? []).join(",");
  return `${fenHead}|${moves}`;
}

function countGroup({ file }) {
  const cases = loadCases(file);
  const seen = new Set();
  let distinct = 0;
  for (const ruleCase of cases) {
    if (ruleCase.knownGap) continue;
    const key = dedupKey(ruleCase);
    if (seen.has(key)) continue;
    seen.add(key);
    distinct++;
  }
  return distinct;
}

function main() {
  const results = GROUPS.map((spec) => ({ ...spec, count: countGroup(spec) }));

  let total = 0;
  const failures = [];
  for (const r of results) {
    const counted = r.cap !== undefined ? Math.min(r.count, r.cap) : r.count;
    total += counted;
    if (r.count < r.min) {
      failures.push(
        `${r.group}: ${r.count} case(s), below TDD §14.1.1 minimum ${r.min}`,
      );
    }
  }

  console.log("R-021 rule-fixture count (TDD §14.1 / §14.1.1):");
  for (const r of results) {
    const capNote =
      r.cap !== undefined ? ` (capped at ${r.cap} for total)` : "";
    console.log(`  ${r.group}: ${r.count}${capNote}`);
  }
  console.log(`  TOTAL (counted toward 200): ${total}`);

  if (total < TOTAL_MIN) {
    failures.push(`total ${total} is below the §14.1.1 target of ${TOTAL_MIN}`);
  }

  if (failures.length > 0) {
    for (const f of failures) console.error(`FAIL: ${f}`);
    process.exit(1);
  }
  console.log("All groups meet their TDD §14.1.1 minimum and total >= 200.");
}

main();
