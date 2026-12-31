// CI gate (bug S2 / TC-R054-01): headless-Chromium check that the exercise
// screen's board squares and the roadmap screen's buttons are >=44px at a
// 360px viewport, and that no viewport width causes horizontal scroll.
// Measures the real built app rather than trusting CSS arithmetic.
// Usage: node tools/tap-target-check.mjs (expects apps/web/dist to already
// exist -- run `pnpm --filter web build` first).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startStaticServer } from "./static-server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const distDir = path.join(root, "apps/web/dist");
const PORT = 4175;
const MIN_SQUARE_PX = 44;

const level0 = JSON.parse(
  readFileSync(path.join(root, "data/content/levels/level-0.json"), "utf8"),
);
// lesson-select buttons + the practice-match button.
const MIN_ROADMAP_BUTTONS = level0.lessonIds.length + 1;

// BUG S2 (R-054): the roadmap screen's lesson + practice buttons must be
// >=44px before any lesson is picked (.roadmap-screen had no CSS at all).
async function measureRoadmapButtons(page, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  await page.waitForSelector('[data-testid="roadmap-screen"]');
  const boxes = await page
    .locator('[data-testid="roadmap-screen"] button')
    .evaluateAll((buttons) =>
      buttons.map((b) => {
        const rect = b.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      }),
    );
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  const clientWidth = await page.evaluate(
    () => document.documentElement.clientWidth,
  );
  return { boxes, scrollWidth, clientWidth };
}

// Returns how many problems it found, so callers can accumulate.
function checkRoadmapButtons(roadmap, label) {
  let failures = 0;
  if (roadmap.boxes.length < MIN_ROADMAP_BUTTONS) {
    console.error(
      `FAIL: only ${roadmap.boxes.length} roadmap button(s) found at ${label} (expected >=${MIN_ROADMAP_BUTTONS}: ${level0.lessonIds.length} lesson(s) + practice button) -- selector may be stale.`,
    );
    failures++;
  }
  const tooSmall = roadmap.boxes.filter(
    (b) => b.width < MIN_SQUARE_PX || b.height < MIN_SQUARE_PX,
  );
  console.log(
    `${label}: ${roadmap.boxes.length} roadmap button(s), smallest ${Math.min(...roadmap.boxes.map((b) => Math.min(b.width, b.height))).toFixed(1)}px`,
  );
  if (tooSmall.length > 0) {
    console.error(
      `FAIL: ${tooSmall.length} roadmap button(s) below ${MIN_SQUARE_PX}px at ${label} (BUG S2 / R-054): ${JSON.stringify(tooSmall)}`,
    );
    failures++;
  }
  if (roadmap.scrollWidth > roadmap.clientWidth) {
    console.error(
      `FAIL: horizontal scroll on roadmap screen at ${label} (scrollWidth ${roadmap.scrollWidth} > clientWidth ${roadmap.clientWidth}).`,
    );
    failures++;
  }
  return failures;
}

async function measure(page, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
  // The app opens on the roadmap now; pick a lesson to reach a board.
  await page.waitForSelector('[data-testid="lesson-select-l0-board-01"]');
  await page.click('[data-testid="lesson-select-l0-board-01"]');
  await page.waitForSelector('[data-testid="boardview"] svg');
  const boardBox = await page
    .locator('[data-testid="boardview"] svg')
    .boundingBox();
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  const clientWidth = await page.evaluate(
    () => document.documentElement.clientWidth,
  );
  return {
    squarePx: boardBox.width / 8,
    boardPx: boardBox.width,
    scrollWidth,
    clientWidth,
  };
}

async function main() {
  if (!existsSync(path.join(distDir, "index.html"))) {
    console.error(
      `${distDir} has no index.html -- run "pnpm --filter web build" first.`,
    );
    process.exit(1);
  }

  const server = await startStaticServer(distDir, PORT);
  const browser = await chromium.launch();
  let failures = 0;
  try {
    const page = await browser.newPage();

    const roadmap = await measureRoadmapButtons(page, {
      width: 360,
      height: 740,
    });
    failures += checkRoadmapButtons(roadmap, "360x740 viewport");

    // Exact viewport from the BUG S2 report (360x640), not just the usual
    // 360x740 mobile constant -- re-measure at the reporter's own size.
    const roadmap640 = await measureRoadmapButtons(page, {
      width: 360,
      height: 640,
    });
    failures += checkRoadmapButtons(roadmap640, "360x640 viewport");

    const mobile = await measure(page, { width: 360, height: 740 });
    console.log(
      `360px viewport: square ${mobile.squarePx.toFixed(1)}px, board ${mobile.boardPx.toFixed(1)}px, scrollWidth ${mobile.scrollWidth} vs clientWidth ${mobile.clientWidth}`,
    );
    if (mobile.squarePx < MIN_SQUARE_PX) {
      console.error(
        `FAIL: square size ${mobile.squarePx.toFixed(1)}px < ${MIN_SQUARE_PX}px at 360px viewport (TC-R054-01).`,
      );
      failures++;
    }
    if (mobile.scrollWidth > mobile.clientWidth) {
      console.error(
        `FAIL: horizontal scroll at 360px viewport (scrollWidth ${mobile.scrollWidth} > clientWidth ${mobile.clientWidth}).`,
      );
      failures++;
    }

    const desktop = await measure(page, { width: 1280, height: 800 });
    console.log(
      `1280px viewport: square ${desktop.squarePx.toFixed(1)}px, board ${desktop.boardPx.toFixed(1)}px, scrollWidth ${desktop.scrollWidth} vs clientWidth ${desktop.clientWidth}`,
    );
    if (desktop.scrollWidth > desktop.clientWidth) {
      console.error(
        `FAIL: horizontal scroll at 1280px viewport (scrollWidth ${desktop.scrollWidth} > clientWidth ${desktop.clientWidth}).`,
      );
      failures++;
    }
  } finally {
    await browser.close();
    await server.close();
  }

  if (failures > 0) {
    console.error(`${failures} tap-target check(s) failed.`);
    process.exit(1);
  }
  console.log(
    "Tap-target check passed: roadmap buttons and board squares >=44px at 360px, no horizontal scroll.",
  );
}

main();
