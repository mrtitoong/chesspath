// CI gate (C6, R-002/R-003, TDD §5): headless-Chromium check of the real
// l0-board-01 lesson content against the built app's localStorage progress.
// Covers the backlog's 3 ACs end to end (unit tests cover progressEvents.ts
// itself in isolation):
//   AC1 - finish 3/6 exercises, reload -> resumes at exercise 4.
//   AC2 - corrupted localStorage doesn't crash the app.
//   AC3 - answer all 3 lesson-test questions wrong -> still proceeds (now
//         onward to the checkpoint's ineligible screen, C10/R-004: level-0
//         has a checkpoint, so finishing the demo lesson's test moves on to
//         it instead of stopping at a dead-end "done" screen).
// Taps real squares read from data/content (never invented fixtures) via
// cm-chessboard's [data-square] attribute.
// Usage: node tools/lesson-reload-check.mjs (expects apps/web/dist to
// already exist -- run `pnpm --filter web build` first).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startStaticServer } from "./static-server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const distDir = path.join(root, "apps/web/dist");
const contentDir = path.join(root, "data/content/level-0/exercises");
const PORT = 4176;

function loadExercise(id) {
  return JSON.parse(readFileSync(path.join(contentDir, `${id}.json`), "utf8"));
}

// Any square that is not the correct answer counts as wrong for click_square
// (boardMode "teaching", empty FEN -- no "rejected" occupied-square case).
function wrongSquareFor(exercise) {
  return exercise.correct.squares[0] === "a1" ? "a2" : "a1";
}

async function answer(page, exerciseId, { correct }) {
  const exercise = loadExercise(exerciseId);
  await page.waitForSelector('[data-testid="exercise-board"]');
  if (exercise.type === "true_false") {
    const buttons = page.locator('[data-testid="true-false-options"] button');
    const wantTrue = correct
      ? exercise.correct.answer
      : !exercise.correct.answer;
    await buttons.nth(wantTrue ? 0 : 1).click();
  } else {
    const square = correct
      ? exercise.correct.squares[0]
      : wrongSquareFor(exercise);
    await page.click(`[data-square="${square}"]`);
  }
}

async function clickNext(page) {
  await page.click('[data-testid="next-button"]');
}

// Reselect the lesson after each reload; it resets App's view state.
async function selectLessonFromRoadmap(page) {
  await page.waitForSelector('[data-testid="lesson-select-l0-board-01"]');
  await page.click('[data-testid="lesson-select-l0-board-01"]');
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
  const failures = [];
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
    await selectLessonFromRoadmap(page);
    await page.waitForSelector('[data-testid="lesson-start-button"]');
    await page.click('[data-testid="lesson-start-button"]');

    // AC1: finish exercises 1-3 (of 6) correctly, reload, resume at 4/6.
    for (const id of [
      "l0-board-01-ex1",
      "l0-board-01-ex2",
      "l0-board-01-ex3",
    ]) {
      await answer(page, id, { correct: true });
      await clickNext(page);
    }
    await page.reload({ waitUntil: "load" });
    await selectLessonFromRoadmap(page);
    const progressText = await page
      .locator('[data-testid="exercise-progress"]')
      .textContent();
    if (!progressText?.includes("4/6")) {
      failures.push(
        `AC1 FAIL: expected to resume at 4/6 after reload, got "${progressText}".`,
      );
    } else {
      console.log(`AC1 ok: resumed at "${progressText.trim()}" after reload.`);
    }

    // AC2: corrupt localStorage, reload, app must not crash.
    await page.evaluate(() => {
      window.localStorage.setItem("progress_events", "{not json");
    });
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#app");
    const appHasContent = await page.evaluate(
      () => (document.getElementById("app")?.textContent ?? "").length > 0,
    );
    if (pageErrors.length > 0 || !appHasContent) {
      failures.push(
        `AC2 FAIL: corrupted localStorage caused a crash or blank app (pageErrors: ${JSON.stringify(pageErrors)}).`,
      );
    } else {
      console.log("AC2 ok: corrupted localStorage did not crash the app.");
    }

    // Corruption above wiped valid progress for this lesson too (including
    // the 3 already-done exercises), so it's back at the explain screen --
    // start again and finish all 6 exercises.
    await selectLessonFromRoadmap(page);
    await page.click('[data-testid="lesson-start-button"]');
    for (const id of [
      "l0-board-01-ex1",
      "l0-board-01-ex2",
      "l0-board-01-ex3",
      "l0-board-01-ex4",
      "l0-board-01-ex5",
      "l0-board-01-ex6",
    ]) {
      await answer(page, id, { correct: true });
      await clickNext(page);
    }

    // AC3: answer all 3 lesson-test questions wrong -- still reaches "done".
    for (const id of [
      "l0-board-01-test1",
      "l0-board-01-test2",
      "l0-board-01-test3",
    ]) {
      await answer(page, id, { correct: false });
      await clickNext(page);
    }
    await page.waitForSelector('[data-testid="checkpoint-ineligible"]', {
      timeout: 5_000,
    });
    console.log(
      "AC3 ok: 3/3 wrong lesson-test answers still proceeded on to the checkpoint.",
    );
  } catch (error) {
    failures.push(`unexpected error: ${error.message}`);
  } finally {
    await browser.close();
    await server.close();
  }

  if (failures.length > 0) {
    for (const f of failures) console.error(`FAIL: ${f}`);
    console.error(`${failures.length} lesson-reload check(s) failed.`);
    process.exit(1);
  }
  console.log("Lesson-reload check passed: AC1, AC2, AC3 all hold.");
}

main();
