// Proves the license-check red/green behaviour against synthetic
// `pnpm licenses list --json` data, without merging a trial dependency into
// the lockfile. `fullReport` defaults to `prodReport` when a case doesn't
// need to distinguish them. Run: node tools/license-check.test.mjs
import { evaluateReport } from "./license-check-core.mjs";

const cases = [
  {
    name: "blocks a named package in apps/web regardless of its license",
    app: "@chesspath/web",
    prodReport: {
      MIT: [{ name: "chessground", versions: ["9.1.1"] }],
    },
    expectViolation: true,
    expectedSubstring: "chessground",
  },
  {
    name: "blocks a non-allowlisted license in any app",
    app: "@chesspath/api",
    prodReport: {
      "GPL-3.0-only": [{ name: "some-gpl-lib", versions: ["2.0.0"] }],
    },
    expectViolation: true,
    expectedSubstring: "some-gpl-lib",
  },
  {
    name: "blocks AGPL the same way as any other non-allowlisted license",
    app: "@chesspath/worker",
    prodReport: {
      "AGPL-3.0-only": [{ name: "some-agpl-lib", versions: ["1.0.0"] }],
    },
    expectViolation: true,
    expectedSubstring: "some-agpl-lib",
  },
  {
    name: "passes the current repo's real apps/web production tree",
    app: "@chesspath/web",
    prodReport: {
      MIT: [
        { name: "react", versions: ["19.3.1"] },
        { name: "react-dom", versions: ["19.3.1"] },
        { name: "scheduler", versions: ["0.28.0"] },
      ],
    },
    expectViolation: false,
  },
  {
    name: "does not flag a first-party workspace package",
    app: "@chesspath/web",
    prodReport: {
      UNLICENSED: [{ name: "@chesspath/chess-core", versions: ["0.0.0"] }],
    },
    expectViolation: false,
  },
  {
    name: "blocks a named package in apps/web even when it's dev-only (not in the production tree)",
    app: "@chesspath/web",
    prodReport: {
      MIT: [{ name: "react", versions: ["19.3.1"] }],
    },
    fullReport: {
      MIT: [{ name: "react", versions: ["19.3.1"] }],
      "GPL-3.0-or-later": [{ name: "chessground", versions: ["9.2.1"] }],
    },
    expectViolation: true,
    expectedSubstring: "chessground",
  },
];

let failures = 0;

for (const testCase of cases) {
  const violations = evaluateReport(
    testCase.app,
    testCase.prodReport,
    testCase.fullReport,
  );

  if (testCase.expectViolation) {
    if (violations.length === 0) {
      console.error(
        `FAIL: ${testCase.name} -- expected a violation, got none.`,
      );
      failures++;
      continue;
    }
    if (!violations.some((v) => v.includes(testCase.expectedSubstring))) {
      console.error(
        `FAIL: ${testCase.name} -- violation didn't name the package.\n${violations.join("\n")}`,
      );
      failures++;
      continue;
    }
    console.log(`OK: ${testCase.name} -> red (${violations[0]})`);
  } else {
    if (violations.length > 0) {
      console.error(
        `FAIL: ${testCase.name} -- expected no violation, got:\n${violations.join("\n")}`,
      );
      failures++;
      continue;
    }
    console.log(`OK: ${testCase.name} -> green`);
  }
}

if (failures > 0) {
  console.error(`${failures} license-check self-test case(s) failed.`);
  process.exit(1);
}
console.log("All license-check self-test cases behaved as expected.");
