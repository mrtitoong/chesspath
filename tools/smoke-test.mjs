// CI gate (TDD §14): headless-Chromium smoke test against the built web app.
// Fails if the first screen doesn't appear, or if any console.error,
// uncaught page error, or failed request happens along the way.
// Usage: node tools/smoke-test.mjs (expects apps/web/dist to already exist --
// run `pnpm --filter web build` first).
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { runSmokeCheck } from "./smoke-check-core.mjs";
import { startStaticServer } from "./static-server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const distDir = path.join(root, "apps/web/dist");
const PORT = 4173;

async function main() {
  if (!existsSync(path.join(distDir, "index.html"))) {
    console.error(
      `${distDir} has no index.html -- run "pnpm --filter web build" first.`,
    );
    process.exit(1);
  }

  // Guards against vite-plugin-static-copy silently dropping cm-chessboard's
  // nested assets (pieces/markers/arrows SVGs 404 at runtime otherwise).
  const pieceAsset = path.join(distDir, "cm-chessboard/pieces/standard.svg");
  if (!existsSync(pieceAsset)) {
    console.error(
      `${pieceAsset} is missing -- cm-chessboard piece assets were not copied into the build.`,
    );
    process.exit(1);
  }

  const server = await startStaticServer(distDir, PORT);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const { ok, problems } = await runSmokeCheck(page, {
      url: `http://localhost:${PORT}/`,
      waitForSelector: "#app",
    });

    if (!ok) {
      for (const problem of problems) console.error(`FAIL: ${problem}`);
      console.error(`Smoke test failed with ${problems.length} problem(s).`);
      process.exit(1);
    }
    console.log("Smoke test passed: first screen rendered, no errors.");
  } finally {
    await browser.close();
    await server.close();
  }
}

main();
