// CI gate (C10, R-004/R-002, GWT-FP-03/04): headless-Chromium check of the
// real level-0 checkpoint (data/content/levels/level-0.json) against the
// built app. Unit tests cover grading/eligibility (lesson-engine's own
// checkpoint.test.ts, #42) and CheckpointScreen's UI wiring with synthetic
// fixtures (CheckpointScreen.test.tsx); this script instead proves the real
// App.tsx + webContentLoader + real content + real locale strings hang
// together end to end:
//   AC2 - finish the only playable demo lesson (l0-board-01) -> checkpoint
//         is still ineligible, missing l0-setup-02 and l0-king-03.
//   AC1 - with all 3 real lessons marked done (seeded progress, same
//         localStorage technique as lesson-reload-check.mjs's AC2).
//         answering 7/10 of the checkpoint's own real exercises -> no
//         congrats, immediate unlimited retry; answering 8/10 -> congrats
//         within well under 1s, "Trận thực hành" placeholder reachable.
// Two of the checkpoint's 10 real exercises (l0-king-03-ex1/ex2) are
// drag-style "move" exercises with no placePiece -- ExerciseBoard has no tap
// handler for that shape yet (separate, future work), so they're always
// left unanswered here, which gradeCheckpoint already counts as wrong. That
// still allows a real 7/10 and 8/10 via the other 8 supported exercises
// (click_square, true_false, piece-placement), matching level-0's real
// passPercent of 80.
// Usage: node tools/checkpoint-check.mjs (expects apps/web/dist to already
// exist -- run `pnpm --filter web build` first).
import { existsSync, readFileSync } from "node:fs";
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
const PORT = 4177;

function loadJson(dir, id) {
  return JSON.parse(readFileSync(path.join(dir, `${id}.json`), "utf8"));
}

const level = loadJson(levelsDir, "level-0");
const checkpoint = level.checkpoints[0];
const lessons = level.lessonIds.map((id) => loadJson(lessonsDir, id));
const demoLesson = lessons.find((l) => l.id === "l0-board-01");

function wrongSquareFor(correctSquare) {
  return correctSquare === "a1" ? "a2" : "a1";
}

// Seeds progress events marking every real lesson in level-0 fully done
// (all exerciseIds + its test), the same shape apps/web's own LessonFlow
// writes (progressEvents.ts) -- makes the checkpoint eligible without
// having to play through l0-setup-02/l0-king-03, which aren't wired into
// any playable route in apps/web yet.
function allLessonsDoneEvents() {
  const events = [];
  let ts = 1;
  for (const lesson of lessons) {
    for (const exerciseId of lesson.exerciseIds) {
      events.push({
        type: "exercise_completed",
        lessonId: lesson.id,
        exerciseId,
        ts: ts++,
      });
    }
    if (lesson.test) {
      events.push({
        type: "lesson_test_completed",
        lessonId: lesson.id,
        ts: ts++,
      });
    }
  }
  return events;
}

// Answers one real exercise by id (demo lesson or checkpoint, same JSON
// shape either way). `wantCorrect` is ignored for the two unsupported
// drag-move exercises (no placePiece, correct.steps instead of
// correct.squares) -- those are always left unanswered, same as a learner
// who never taps a valid square; gradeCheckpoint already counts that as
// wrong.
async function answerExercise(page, exerciseId, { wantCorrect }) {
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
  }
  // else: drag-move exercise, no supported tap -- leave unanswered.
  await page.click('[data-testid="next-button"]');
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

    await page.goto(`http://localhost:${PORT}/`, { waitUntil: "load" });

    // AC2: finish the demo lesson for real; the checkpoint needs all 3 real
    // lessons, so it must still refuse entry and name what's missing.
    await page.waitForSelector('[data-testid="lesson-start-button"]');
    await page.click('[data-testid="lesson-start-button"]');
    for (const id of demoLesson.exerciseIds) {
      await answerExercise(page, id, { wantCorrect: true });
    }
    for (const id of demoLesson.test.exerciseIds) {
      await answerExercise(page, id, { wantCorrect: false });
    }
    await page.waitForSelector('[data-testid="checkpoint-ineligible"]', {
      timeout: 5_000,
    });
    const missingText = await page
      .locator('[data-testid="checkpoint-missing-lessons"]')
      .textContent();
    if (
      !missingText?.includes("l0-setup-02") ||
      !missingText?.includes("l0-king-03")
    ) {
      failures.push(
        `AC2 FAIL: expected l0-setup-02 and l0-king-03 listed as missing, got "${missingText}".`,
      );
    } else {
      console.log(
        `AC2 ok: checkpoint ineligible after only the demo lesson, missing: "${missingText.trim()}".`,
      );
    }

    // AC1: seed all 3 real lessons as done, reload -> lands straight in the
    // checkpoint's test phase (eligible).
    await page.evaluate((events) => {
      window.localStorage.setItem(
        "progress_events",
        JSON.stringify({ schemaVersion: 1, events }),
      );
    }, allLessonsDoneEvents());
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector('[data-testid="exercise-progress"]', {
      timeout: 5_000,
    });

    // 7/10: all 8 supported exercises answered correct except one, plus the
    // 2 unsupported drag-move ones -- 7 correct total, below passPercent 80.
    const supportedIds = checkpoint.exerciseIds.filter((id) => {
      const ex = loadJson(exercisesDir, id);
      return ex.type === "true_false" || Boolean(ex.correct.squares);
    });
    for (const id of checkpoint.exerciseIds) {
      const isFirstSupported = id === supportedIds[0];
      await answerExercise(page, id, {
        wantCorrect: supportedIds.includes(id) && !isFirstSupported,
      });
    }
    await page.waitForSelector('[data-testid="checkpoint-result"]', {
      timeout: 5_000,
    });
    const score7 = await page
      .locator('[data-testid="checkpoint-score"]')
      .textContent();
    const hasPass7 =
      (await page.locator('[data-testid="checkpoint-pass-message"]').count()) >
      0;
    if (!score7?.includes("7/10") || hasPass7) {
      failures.push(
        `AC1 FAIL (7/10): expected "7/10" and no congrats, got score="${score7}" pass=${hasPass7}.`,
      );
    } else {
      console.log(`AC1 ok: 7/10 shows "${score7.trim()}", no congrats.`);
    }
    await page.click('[data-testid="checkpoint-retry-button"]');
    await page.waitForSelector('[data-testid="exercise-progress"]', {
      timeout: 5_000,
    });
    const resumeText = await page
      .locator('[data-testid="exercise-progress"]')
      .textContent();
    if (!resumeText?.includes("1/10")) {
      failures.push(
        `AC1 FAIL: retry did not start the checkpoint test over, got "${resumeText}".`,
      );
    } else {
      console.log("AC1 ok: retry restarts the checkpoint test, unlimited.");
    }

    // 8/10: every supported exercise correct, only the 2 unsupported ones
    // wrong -- meets passPercent 80 exactly.
    const start = Date.now();
    for (const id of checkpoint.exerciseIds) {
      await answerExercise(page, id, {
        wantCorrect: supportedIds.includes(id),
      });
    }
    await page.waitForSelector('[data-testid="checkpoint-pass-message"]', {
      timeout: 5_000,
    });
    const elapsedMs = Date.now() - start;
    const score8 = await page
      .locator('[data-testid="checkpoint-score"]')
      .textContent();
    if (!score8?.includes("8/10") || elapsedMs > 1_000) {
      failures.push(
        `AC1 FAIL (8/10): expected "8/10" congrats within 1s, got score="${score8}" elapsedMs=${elapsedMs}.`,
      );
    } else {
      console.log(
        `AC1 ok: 8/10 shows congrats ("${score8.trim()}") in ${elapsedMs}ms.`,
      );
    }

    await page.click('[data-testid="checkpoint-practice-button"]');
    await page.waitForSelector('[data-testid="checkpoint-practice"]', {
      timeout: 5_000,
    });
    console.log('AC1 ok: "Trận thực hành" leads to the placeholder screen.');
  } catch (error) {
    failures.push(`unexpected error: ${error.message}`);
  } finally {
    await browser.close();
    await server.close();
  }

  if (failures.length > 0) {
    for (const f of failures) console.error(`FAIL: ${f}`);
    console.error(`${failures.length} checkpoint check(s) failed.`);
    process.exit(1);
  }
  console.log("Checkpoint check passed: AC1, AC2 all hold on real content.");
}

main();
