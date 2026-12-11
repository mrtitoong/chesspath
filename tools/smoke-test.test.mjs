// Proves the smoke-check red/green behaviour against two static fixture
// pages (tests/smoke-fixtures/), instead of against apps/web itself -- so no
// deliberately-broken component is ever merged into the real app.
// Run: node tools/smoke-test.test.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { runSmokeCheck } from "./smoke-check-core.mjs";
import { startStaticServer } from "./static-server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const fixturesDir = path.join(root, "tests/smoke-fixtures");
const PORT = 4174;

async function main() {
  let failures = 0;
  const server = await startStaticServer(fixturesDir, PORT);
  const browser = await chromium.launch();
  try {
    const cleanPage = await browser.newPage();
    const clean = await runSmokeCheck(cleanPage, {
      url: `http://localhost:${PORT}/clean/`,
      waitForSelector: "#app",
      timeoutMs: 5_000,
    });
    await cleanPage.close();
    if (!clean.ok) {
      console.error(
        `FAIL: clean fixture expected to pass, got problems:\n${clean.problems.join("\n")}`,
      );
      failures++;
    } else {
      console.log("OK: clean fixture -> smoke check passes (green).");
    }

    const throwingPage = await browser.newPage();
    const throwing = await runSmokeCheck(throwingPage, {
      url: `http://localhost:${PORT}/throwing/`,
      waitForSelector: "#app",
      timeoutMs: 5_000,
    });
    await throwingPage.close();
    if (throwing.ok) {
      console.error(
        "FAIL: throwing fixture expected to fail, but smoke check passed.",
      );
      failures++;
    } else if (
      !throwing.problems.some(
        (p) =>
          p.includes("pageerror") &&
          p.includes("deliberate smoke-test fixture error"),
      )
    ) {
      console.error(
        `FAIL: throwing fixture failed, but not with the expected pageerror+trace:\n${throwing.problems.join("\n")}`,
      );
      failures++;
    } else {
      console.log(
        `OK: throwing fixture -> smoke check fails with trace (red):\n${throwing.problems[0]}`,
      );
    }
  } finally {
    await browser.close();
    await server.close();
  }

  if (failures > 0) {
    console.error(`${failures} smoke-check self-test case(s) failed.`);
    process.exit(1);
  }
  console.log("All smoke-check self-test cases behaved as expected.");
}

main();
