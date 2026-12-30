// CI gate (C8, R-001-004/R-009, TDD §14, docs/qa/test-plan-first-playable.md):
// full guest "first playable" walkthrough against the real built app --
// roadmap -> all 3 real level-0 lessons (one deliberate wrong answer on the
// very first exercise of the run, up to its real hintAfterWrongAttempts, to
// prove the hint flow, TC-C4-02/03) -> checkpoint pass (TC-C10-02) ->
// practice match -> resign (TC-C11-10: ends immediately, no AI move needed)
// -> summary (TC-C11-03) -> back to roadmap. Runs RUNS_PER_VIEWPORT times on
// both a 360px and a desktop viewport (same constants as
// tools/tap-target-check.mjs), asserting zero console errors each run (AC:
// "pass 10/10 lan lien tiep, 0 loi console, ca hai viewport"). Records one
// video per run under test-results/ (AC: "video artifact").
// Usage: node tools/e2e-first-playable.mjs (expects apps/web/dist to already
// exist -- run `pnpm --filter web build` first).
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startStaticServer } from "./static-server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const distDir = path.join(root, "apps/web/dist");
const levelsDir = path.join(root, "data/content/levels");
const lessonsDir = path.join(root, "data/content/level-0/lessons");
const exercisesDir = path.join(root, "data/content/level-0/exercises");
const videoDir = path.join(root, "test-results/e2e-first-playable");
const PORT = 4191;
const RUNS_PER_VIEWPORT = 10;
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const MOBILE_VIEWPORT = { width: 360, height: 740 };

function loadJson(dir, id) {
  return JSON.parse(readFileSync(path.join(dir, `${id}.json`), "utf8"));
}

const level = loadJson(levelsDir, "level-0");
const lessons = level.lessonIds.map((id) => loadJson(lessonsDir, id));

function wrongSquareFor(correctSquare) {
  return correctSquare === "a1" ? "a2" : "a1";
}

// Generic "answer one real exercise by id" (true_false, click_square /
// piece-placement, move) -- same real-content shape as
// tools/checkpoint-check.mjs's selectAnswer, kept local rather than shared
// since each script answers a different real subset of exercises.
async function selectAnswer(page, exerciseId, { wantCorrect }) {
  const exercise = loadJson(exercisesDir, exerciseId);
  await page.waitForSelector('[data-testid="exercise-board"]');
  if (exercise.type === "true_false") {
    const wantTrue = wantCorrect
      ? exercise.correct.answer
      : !exercise.correct.answer;
    await page
      .locator('[data-testid="true-false-options"] button')
      .nth(wantTrue ? 0 : 1)
      .click();
  } else if (exercise.correct.squares) {
    const square = wantCorrect
      ? exercise.correct.squares[0]
      : wrongSquareFor(exercise.correct.squares[0]);
    await page.click(`[data-square="${square}"]`);
  } else if (exercise.correct.steps) {
    if (!wantCorrect) {
      throw new Error(
        `wrong answer not supported for move exercise ${exerciseId}`,
      );
    }
    const uci = exercise.correct.steps[0].accepted[0];
    await page.click(`[data-square="${uci.slice(0, 2)}"]`);
    await page.click(`[data-square="${uci.slice(2, 4)}"]`);
  }
}

async function clickNext(page) {
  await page.click('[data-testid="next-button"]');
}

async function answerExerciseCorrectly(page, exerciseId) {
  await selectAnswer(page, exerciseId, { wantCorrect: true });
  await clickNext(page);
}

// TC-C4-02/03: deliberately wrong up to the exercise's real
// hintAfterWrongAttempts threshold must surface the hint UI before moving
// on with a correct answer.
async function answerWithHintTriggered(page, exerciseId) {
  const exercise = loadJson(exercisesDir, exerciseId);
  const threshold = exercise.hintAfterWrongAttempts ?? 2;
  for (let i = 0; i < threshold; i++) {
    await selectAnswer(page, exerciseId, { wantCorrect: false });
  }
  await page.waitForSelector('[data-testid="hint-button"]', {
    timeout: 5_000,
  });
  await page.click('[data-testid="hint-button"]');
  await page.waitForSelector('[data-testid="exercise-hint"]');
  await answerExerciseCorrectly(page, exerciseId);
}

// Finishes one real lesson end to end from the roadmap: picks it, works
// through its exercises, then its 3-question test. `triggerHint` is only
// true once per run (the first exercise of the first lesson), matching the
// spec's "(1 lan sai co goi y)".
async function completeLesson(page, lesson, { triggerHint }) {
  await page.waitForSelector(`[data-testid="lesson-select-${lesson.id}"]`);
  await page.click(`[data-testid="lesson-select-${lesson.id}"]`);
  await page.waitForSelector('[data-testid="lesson-start-button"]');
  await page.click('[data-testid="lesson-start-button"]');
  const [firstId, ...restIds] = lesson.exerciseIds;
  if (triggerHint) {
    await answerWithHintTriggered(page, firstId);
  } else {
    await answerExerciseCorrectly(page, firstId);
  }
  for (const id of restIds) {
    await answerExerciseCorrectly(page, id);
  }
  for (const id of lesson.test.exerciseIds) {
    await answerExerciseCorrectly(page, id);
  }
}

// After the first two real lessons the checkpoint is still ineligible (same
// screen contract as checkpoint-check.mjs's AC2) -- back out to the roadmap
// so the next lesson can be picked from there.
async function backToRoadmapFromIneligible(page) {
  await page.waitForSelector('[data-testid="checkpoint-ineligible"]', {
    timeout: 5_000,
  });
  await page.click('[data-testid="checkpoint-back-to-roadmap"]');
  await page.waitForSelector('[data-testid="roadmap-screen"]', {
    timeout: 5_000,
  });
}

// "Kiem tra rut gon dat": answers every real checkpoint exercise correctly
// (always well clear of the real passPercent threshold, TC-C10-02) and
// waits for the congrats message.
async function passCheckpoint(page, checkpoint) {
  await page.waitForSelector('[data-testid="exercise-progress"]', {
    timeout: 5_000,
  });
  for (const id of checkpoint.exerciseIds) {
    await answerExerciseCorrectly(page, id);
  }
  await page.waitForSelector('[data-testid="checkpoint-pass-message"]', {
    timeout: 5_000,
  });
}

// "Tran thuc hanh ... den khi xin thua": resigning ends the match
// immediately without an AI confirmation or move (TC-C11-10), so this
// doesn't need to play out real chess moves against the engine.
async function playPracticeUntilResign(page) {
  await page.click('[data-testid="checkpoint-practice-button"]');
  await page.waitForSelector('[data-testid="resign-button"]', {
    timeout: 15_000,
  });
  await page.click('[data-testid="resign-button"]');
  await page.waitForSelector('[data-testid="practice-result"]', {
    timeout: 5_000,
  });
}

// TC-C11-03: the summary screen's "Ve Lo trinh" button returns to the
// roadmap.
async function backToRoadmapFromSummary(page) {
  await page.click('[data-testid="back-to-roadmap-button"]');
  await page.waitForSelector('[data-testid="roadmap-screen"]', {
    timeout: 5_000,
  });
}

async function runOnce(browser, viewport, videoPath) {
  const context = await browser.newContext({
    viewport,
    recordVideo: { dir: path.dirname(videoPath), size: viewport },
  });
  const consoleErrors = [];
  const page = await context.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  let threwError = null;
  try {
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });
    await page.waitForSelector('[data-testid="roadmap-screen"]');

    for (let i = 0; i < lessons.length; i++) {
      await completeLesson(page, lessons[i], { triggerHint: i === 0 });
      if (i < lessons.length - 1) {
        await backToRoadmapFromIneligible(page);
      }
    }

    await passCheckpoint(page, level.checkpoints[0]);
    await playPracticeUntilResign(page);
    await backToRoadmapFromSummary(page);
  } catch (error) {
    threwError = error;
    console.error(`  run failed at ${page.url()}`);
    await page
      .screenshot({ path: videoPath.replace(/\.webm$/, "-FAILED.png") })
      .catch(() => {});
  } finally {
    // Always close the context and save the video, even on failure, so a
    // failing run never leaks a context or loses its recording (Khoa review,
    // PR #69).
    const video = page.video();
    await context.close();
    const failed = threwError !== null || consoleErrors.length > 0;
    if (video) {
      const finalPath = failed
        ? videoPath.replace(/\.webm$/, "-FAILED.webm")
        : videoPath;
      await video.saveAs(finalPath);
      await video.delete();
    }
  }

  if (threwError) throw threwError;
  return consoleErrors;
}

async function main() {
  if (!existsSync(path.join(distDir, "index.html"))) {
    console.error(
      `${distDir} has no index.html -- run "pnpm --filter web build" first.`,
    );
    process.exit(1);
  }

  rmSync(videoDir, { recursive: true, force: true });
  mkdirSync(videoDir, { recursive: true });

  const server = await startStaticServer(distDir, PORT);
  const browser = await chromium.launch();
  const failures = [];
  try {
    for (const [label, viewport] of [
      ["mobile-360", MOBILE_VIEWPORT],
      ["desktop-1280", DESKTOP_VIEWPORT],
    ]) {
      for (let run = 1; run <= RUNS_PER_VIEWPORT; run++) {
        const videoPath = path.join(videoDir, `${label}-run${run}.webm`);
        try {
          const consoleErrors = await runOnce(browser, viewport, videoPath);
          if (consoleErrors.length > 0) {
            failures.push(
              `${label} run ${run}/${RUNS_PER_VIEWPORT}: ${consoleErrors.length} console error(s): ${JSON.stringify(consoleErrors)}`,
            );
          } else {
            console.log(
              `${label} run ${run}/${RUNS_PER_VIEWPORT} ok: full first-playable flow, 0 console errors.`,
            );
          }
        } catch (error) {
          failures.push(
            `${label} run ${run}/${RUNS_PER_VIEWPORT}: unexpected error: ${error.message}`,
          );
        }
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }

  if (failures.length > 0) {
    for (const f of failures) console.error(`FAIL: ${f}`);
    console.error(`${failures.length} e2e-first-playable run(s) failed.`);
    process.exit(1);
  }
  console.log(
    `E2E first-playable check passed: ${RUNS_PER_VIEWPORT}/${RUNS_PER_VIEWPORT} consecutive runs, 0 console errors, both viewports. Videos in ${videoDir}.`,
  );
}

main();
