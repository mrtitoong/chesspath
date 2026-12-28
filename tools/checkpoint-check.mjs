// CI gate (C10, R-004/R-002, GWT-FP-03/04): headless-Chromium check of the
// real level-0 checkpoint (data/content/levels/level-0.json) against the
// built app. Unit tests cover grading/eligibility (lesson-engine's own
// checkpoint.test.ts, #42) and CheckpointScreen's UI wiring with synthetic
// fixtures (CheckpointScreen.test.tsx); this script instead proves the real
// App.tsx + webContentLoader + real content + real locale strings hang
// together end to end:
//   AC2 - finish the only playable demo lesson (l0-board-01) -> checkpoint
//         is still ineligible, missing l0-setup-02 and l0-king-03; its "Về
//         Lộ trình" button (C9, Khoa review PR #55) returns to the roadmap
//         instead of being a dead end.
//   AC1 - with all 3 real lessons marked done (seeded progress, same
//         localStorage technique as lesson-reload-check.mjs's AC2).
//         answering one below the pass bar -> no congrats, immediate
//         unlimited retry; answering exactly at the pass bar -> congrats
//         within well under 1s, "Trận thực hành" reaches the real practice
//         match (C9, Khoa review PR #55), not a placeholder.
// The number of exercises deliberately answered wrong is derived from the
// checkpoint's own real passPercent and exerciseIds.length (not hardcoded),
// so this keeps working regardless of how many exercises are supported.
// A "move" exercise (no placePiece, e.g. l0-king-03-ex1/ex2) is answered
// correctly by clicking its accepted uci's from/to squares in turn --
// cm-chessboard's moveInput accepts tap-to-tap the same as drag-drop (R-003).
// Answering one deliberately wrong is left unanswered instead of simulating
// a legal-but-wrong move: gradeCheckpoint already counts an unanswered
// exerciseId as wrong, same end result with no need to compute a second
// legal move here. planWrongIds() spends any exercise with no "answer
// correctly" support (none currently) toward the wrong-count budget first,
// and throws a clear error if that budget is too small to reach a given
// score with real content.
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
const setupLesson = lessons.find((l) => l.id === "l0-setup-02");
const kingLesson = lessons.find((l) => l.id === "l0-king-03");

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
// shape either way). A "wantCorrect: false" move exercise is left
// unanswered rather than playing a legal-but-wrong move: no supported way
// here to pick a second legal move generically (would need chess-core, not
// a dependency of this plain Node script), and leaving it unanswered
// reaches the same gradeCheckpoint outcome (counted as wrong either way).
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
      return;
    }
    const uci = exercise.correct.steps[0].accepted[0];
    await page.click(`[data-square="${uci.slice(0, 2)}"]`);
    await page.click(`[data-square="${uci.slice(2, 4)}"]`);
  }
}

async function answerExercise(page, exerciseId, { wantCorrect }) {
  await selectAnswer(page, exerciseId, { wantCorrect });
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
    // Pick it from the roadmap first.
    await page.waitForSelector(
      `[data-testid="lesson-select-${demoLesson.id}"]`,
    );
    await page.click(`[data-testid="lesson-select-${demoLesson.id}"]`);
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
    // Khoa review (PR #44): CheckpointScreen now shows the lesson's real
    // title here, not its raw id -- assert against that (vi, the app's
    // default language), read from the same lesson JSON the UI resolves.
    if (
      !missingText?.includes(setupLesson.title.vi) ||
      !missingText?.includes(kingLesson.title.vi)
    ) {
      failures.push(
        `AC2 FAIL: expected "${setupLesson.title.vi}" and "${kingLesson.title.vi}" listed as missing, got "${missingText}".`,
      );
    } else {
      console.log(
        `AC2 ok: checkpoint ineligible after only the demo lesson, missing: "${missingText.trim()}".`,
      );
    }

    // C9 scope item 1 (Khoa review, PR #55): the ineligible screen must not
    // be a dead end until F5 -- its "Về Lộ trình" button returns to the
    // roadmap.
    await page.click('[data-testid="checkpoint-back-to-roadmap"]');
    await page.waitForSelector('[data-testid="roadmap-screen"]', {
      timeout: 5_000,
    });
    console.log(
      'AC2 ok: "Về Lộ trình" on the ineligible screen returns to the roadmap.',
    );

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

    // Derive how many of the checkpoint's exercises to deliberately miss,
    // from the real data (passPercent, total) -- not from exercise type, so
    // this keeps working regardless of how many exercises are supported.
    // Integer arithmetic (Khoa review, PR #44 non-blocker): avoids a
    // floating-point (passPercent / 100) * total rounding the threshold off
    // by one, the same class of bug fixed in gradeCheckpoint itself (#47).
    const total = checkpoint.exerciseIds.length;
    const minCorrectToPass = Math.ceil((checkpoint.passPercent * total) / 100);
    const supportedIds = checkpoint.exerciseIds.filter((id) => {
      const ex = loadJson(exercisesDir, id);
      return (
        ex.type === "true_false" ||
        Boolean(ex.correct.squares) ||
        Boolean(ex.correct.steps)
      );
    });
    const unsupportedIds = checkpoint.exerciseIds.filter(
      (id) => !supportedIds.includes(id),
    );
    // Exercises with no supported tap input are always left unanswered
    // (always wrong); pick any further deliberate misses from the
    // supported ones, in order, to reach exactly `wrongCount` wrong.
    function planWrongIds(wrongCount) {
      if (unsupportedIds.length > wrongCount) {
        throw new Error(
          `checkpoint-check.mjs: need ${wrongCount} wrong answer(s) but ${unsupportedIds.length} exercise(s) (${unsupportedIds.join(", ")}) have no supported tap input and are always wrong -- this score isn't reachable with real content.`,
        );
      }
      const deliberateCount = wrongCount - unsupportedIds.length;
      return new Set([
        ...unsupportedIds,
        ...supportedIds.slice(0, deliberateCount),
      ]);
    }

    // Below-threshold case: one fewer correct than the pass bar.
    const failWrongCount = total - minCorrectToPass + 1;
    const failScore = total - failWrongCount;
    const failWrongIds = planWrongIds(failWrongCount);
    for (const id of checkpoint.exerciseIds) {
      await answerExercise(page, id, { wantCorrect: !failWrongIds.has(id) });
    }
    await page.waitForSelector('[data-testid="checkpoint-result"]', {
      timeout: 5_000,
    });
    const scoreFail = await page
      .locator('[data-testid="checkpoint-score"]')
      .textContent();
    const hasPassFail =
      (await page.locator('[data-testid="checkpoint-pass-message"]').count()) >
      0;
    if (!scoreFail?.includes(`${failScore}/${total}`) || hasPassFail) {
      failures.push(
        `AC1 FAIL (${failScore}/${total}): expected "${failScore}/${total}" and no congrats, got score="${scoreFail}" pass=${hasPassFail}.`,
      );
    } else {
      console.log(
        `AC1 ok: ${failScore}/${total} shows "${scoreFail.trim()}", no congrats.`,
      );
    }
    await page.click('[data-testid="checkpoint-retry-button"]');
    await page.waitForSelector('[data-testid="exercise-progress"]', {
      timeout: 5_000,
    });
    const resumeText = await page
      .locator('[data-testid="exercise-progress"]')
      .textContent();
    if (!resumeText?.includes(`1/${total}`)) {
      failures.push(
        `AC1 FAIL: retry did not start the checkpoint test over, got "${resumeText}".`,
      );
    } else {
      console.log("AC1 ok: retry restarts the checkpoint test, unlimited.");
    }

    // Exactly-at-threshold case: passes with the minimum correct count.
    const passWrongCount = total - minCorrectToPass;
    const passScore = total - passWrongCount;
    const passWrongIds = planWrongIds(passWrongCount);
    const allExceptLastId = checkpoint.exerciseIds.slice(0, -1);
    const lastId = checkpoint.exerciseIds[checkpoint.exerciseIds.length - 1];
    for (const id of allExceptLastId) {
      await answerExercise(page, id, { wantCorrect: !passWrongIds.has(id) });
    }
    // Time only from clicking "Tiếp" on the final question to the congrats
    // screen appearing, not the time spent answering the other 9 (blocker 1,
    // PR #44 review): select the last answer first, untimed, then time just
    // the click + transition.
    await selectAnswer(page, lastId, {
      wantCorrect: !passWrongIds.has(lastId),
    });
    const start = Date.now();
    await page.click('[data-testid="next-button"]');
    await page.waitForSelector('[data-testid="checkpoint-pass-message"]', {
      timeout: 5_000,
    });
    const elapsedMs = Date.now() - start;
    const scorePass = await page
      .locator('[data-testid="checkpoint-score"]')
      .textContent();
    if (!scorePass?.includes(`${passScore}/${total}`) || elapsedMs > 1_000) {
      failures.push(
        `AC1 FAIL (${passScore}/${total}): expected "${passScore}/${total}" congrats within 1s, got score="${scorePass}" elapsedMs=${elapsedMs}.`,
      );
    } else {
      console.log(
        `AC1 ok: ${passScore}/${total} shows congrats ("${scorePass.trim()}") in ${elapsedMs}ms.`,
      );
    }

    // C9 scope item 4 (Khoa review, PR #55): "Trận thực hành" after passing
    // leads to the real PracticeScreen (offer-draw-button only renders once
    // its board is up), not a placeholder.
    await page.click('[data-testid="checkpoint-practice-button"]');
    await page.waitForSelector('[data-testid="offer-draw-button"]', {
      timeout: 5_000,
    });
    console.log('AC1 ok: "Trận thực hành" leads to the real practice match.');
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
