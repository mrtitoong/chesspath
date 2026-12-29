// @vitest-environment jsdom
// PracticeScreen wires BoardView + PracticeSession + locale keys (C11, R-009).
// Uses the real @chesspath/engine-adapter package against a scripted fake
// Worker (first-playable.md §4) -- only BoardView (DOM/cm-chessboard) is
// mocked, so the practice-session/turn logic under test is real, not faked.
import { act } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import "../i18n";
import type { AiLevelConfig, EngineWorker } from "@chesspath/engine-adapter";

const { capturedProps } = vi.hoisted(() => ({
  capturedProps: [] as Record<string, unknown>[],
}));

vi.mock("../board/BoardView", () => ({
  BoardView: (props: Record<string, unknown>) => {
    capturedProps.push(props);
    return null;
  },
}));

const { PracticeScreen } = await import("./PracticeScreen");

afterEach(() => {
  cleanup();
  capturedProps.length = 0;
});

function latestBoardProps() {
  return capturedProps[capturedProps.length - 1];
}

const AI_LEVEL: AiLevelConfig = {
  schemaVersion: 1,
  id: "ai-level-1",
  tier: "weakened",
  alwaysAcceptDraw: true,
  timeoutMs: 2000,
  weakened: {
    depth: 1,
    multiPv: 1,
    temperature: 0.3,
    blunderProbability: 0,
    rngSeed: 1,
  },
};

// Replies to uci/isready immediately, and to any "go ..." with the next
// scripted bestmove (first-playable.md §4: no "info ... pv" lines needed --
// practiceSession.ts's playAiMove() falls back to goResult.bestMove).
function createScriptedWorkerFactory(bestMoves: string[]): () => EngineWorker {
  const queue = [...bestMoves];
  return () => {
    const worker: EngineWorker = {
      onmessage: null,
      onerror: null,
      postMessage(command: string) {
        queueMicrotask(() => {
          if (command === "uci") {
            worker.onmessage?.({ data: "uciok" });
          } else if (command === "isready") {
            worker.onmessage?.({ data: "readyok" });
          } else if (command.startsWith("go ")) {
            const move = queue.shift();
            worker.onmessage?.({ data: `bestmove ${move ?? "(none)"}` });
          }
        });
      },
      terminate() {},
    };
    return worker;
  };
}

// A worker that never replies to "go ..." (simulates a hung/crashed search --
// practiceSession.ts's playAiMove() wraps the rejected go() in a
// PracticeEngineError("practice.engine.searchFailed")).
function createHangingGoWorkerFactory(): () => EngineWorker {
  return () => {
    const worker: EngineWorker = {
      onmessage: null,
      onerror: null,
      postMessage(command: string) {
        queueMicrotask(() => {
          if (command === "uci") worker.onmessage?.({ data: "uciok" });
          else if (command === "isready")
            worker.onmessage?.({ data: "readyok" });
          // "go ...": never replies.
        });
      },
      terminate() {},
    };
    return worker;
  };
}

// BUG-01 (Khoa review #63, root cause): the first init() can fail (worker
// onerror, or a timeout) -- failInit() nulls the adapter's worker. Clicking
// "Thử lại" then calls startGame() -> dispose() on that same failed session,
// which used to call send("quit") unconditionally and throw, so the retry
// click itself threw instead of ever starting a fresh session.
function createFailOnceWorkerFactory(bestMoves: string[]): () => EngineWorker {
  let calls = 0;
  const scripted = createScriptedWorkerFactory(bestMoves);
  return () => {
    calls += 1;
    if (calls === 1) {
      const worker: EngineWorker = {
        onmessage: null,
        onerror: null,
        postMessage() {
          queueMicrotask(() => {
            worker.onerror?.({ message: "boom" });
          });
        },
        terminate() {},
      };
      return worker;
    }
    return scripted();
  };
}

it("recovers via the retry button after the first init() fails, instead of the retry click itself throwing (BUG-01)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createFailOnceWorkerFactory([])}
    />,
  );
  await waitFor(() =>
    expect(screen.getByTestId("practice-load-failed")).toBeTruthy(),
  );

  fireEvent.click(screen.getByTestId("practice-retry-button"));

  await waitFor(() =>
    expect(screen.queryByTestId("practice-load-failed")).toBeNull(),
  );
});

it("shows loading, then the board once the engine is ready (GWT-R009-01)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([])}
    />,
  );
  expect(screen.getByTestId("practice-loading")).toBeTruthy();
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  expect(screen.queryByTestId("practice-loading")).toBeNull();
});

it("applies the learner's move then the AI's scripted reply to the board fen (GWT-R009-02)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory(["e7e5"])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  await act(async () => {
    (latestBoardProps().onMoveAttempt as (uci: string) => void)("e2e4");
    await Promise.resolve();
    await Promise.resolve();
  });
  await waitFor(() =>
    expect(latestBoardProps().fen as string).toContain(
      "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR",
    ),
  );
});

it("ends the game as a draw and shows exactly Chơi lại / Về Lộ trình (GWT-R009-03/07)", async () => {
  const onExit = vi.fn();
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([])}
      onExit={onExit}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  fireEvent.click(screen.getByTestId("offer-draw-button"));
  expect(screen.getByTestId("practice-result").textContent).toBe("Ván cờ hòa.");
  expect(screen.getByTestId("play-again-button")).toBeTruthy();
  fireEvent.click(screen.getByTestId("back-to-roadmap-button"));
  expect(onExit).toHaveBeenCalledOnce();
});

it("ends the game as a loss on resign (TC-C11-10)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  fireEvent.click(screen.getByTestId("resign-button"));
  expect(screen.getByTestId("practice-result").textContent).toBe(
    "Bạn đã thua.",
  );
});

it("declines the draw and keeps the game going when the AI level never accepts (Lan 25/12, core-loop.md §4.6)", async () => {
  const declineLevel: AiLevelConfig = { ...AI_LEVEL, alwaysAcceptDraw: false };
  render(
    <PracticeScreen
      aiLevel={declineLevel}
      createWorker={createScriptedWorkerFactory([])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  fireEvent.click(screen.getByTestId("offer-draw-button"));
  expect(screen.getByTestId("practice-draw-declined")).toBeTruthy();
  expect(screen.queryByTestId("practice-result")).toBeNull();
});

it("lets the learner keep playing after the AI declines a draw offer (PR #49 review, Khoa)", async () => {
  const declineLevel: AiLevelConfig = { ...AI_LEVEL, alwaysAcceptDraw: false };
  render(
    <PracticeScreen
      aiLevel={declineLevel}
      createWorker={createScriptedWorkerFactory(["e7e5"])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  fireEvent.click(screen.getByTestId("offer-draw-button"));
  expect(screen.getByTestId("practice-draw-declined")).toBeTruthy();

  await act(async () => {
    (latestBoardProps().onMoveAttempt as (uci: string) => void)("e2e4");
    await Promise.resolve();
    await Promise.resolve();
  });
  await waitFor(() =>
    expect(latestBoardProps().fen as string).toContain(
      "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR",
    ),
  );
  expect(screen.queryByTestId("practice-result")).toBeNull();
});

it("shows a recoverable engine error, then stays recoverable via retry (GWT engine-failure contract, PR #39 review)", async () => {
  // A short timeoutMs so EngineAdapter's own stop()/deadline timers (real,
  // not faked -- GO_DEADLINE_GRACE_MS=500ms) settle within the test's wait.
  const fastTimeoutLevel: AiLevelConfig = { ...AI_LEVEL, timeoutMs: 20 };
  render(
    <PracticeScreen
      aiLevel={fastTimeoutLevel}
      createWorker={createHangingGoWorkerFactory()}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  act(() => {
    (latestBoardProps().onMoveAttempt as (uci: string) => void)("e2e4");
  });
  await waitFor(
    () => expect(screen.getByTestId("practice-engine-error")).toBeTruthy(),
    { timeout: 2000 },
  );

  // retryAiMove() re-triggers the same hanging worker: never softlocks, the
  // error simply reappears instead of the UI getting stuck silently.
  fireEvent.click(screen.getByTestId("retry-ai-move-button"));
  expect(screen.queryByTestId("practice-engine-error")).toBeNull();
  await waitFor(
    () => expect(screen.getByTestId("practice-engine-error")).toBeTruthy(),
    { timeout: 2000 },
  );
});

it("restarts a fresh game on Chơi lại after the game ends", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  fireEvent.click(screen.getByTestId("resign-button"));
  expect(screen.getByTestId("practice-result")).toBeTruthy();

  fireEvent.click(screen.getByTestId("play-again-button"));
  expect(screen.getByTestId("practice-loading")).toBeTruthy();
  await waitFor(() =>
    expect(screen.queryByTestId("practice-loading")).toBeNull(),
  );
  expect(screen.getByTestId("offer-draw-button")).toBeTruthy();
});

it("hides Về Lộ trình when no onExit is given, instead of a dead button", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));
  fireEvent.click(screen.getByTestId("resign-button"));
  expect(screen.getByTestId("practice-result")).toBeTruthy();
  expect(screen.queryByTestId("back-to-roadmap-button")).toBeNull();
  expect(screen.getByTestId("play-again-button")).toBeTruthy();
});

// Scholar's mate (1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6?? 4.Qxf7#): the AI's scripted
// replies cooperate so the learner (always White, GWT-R009-01) delivers
// checkmate on their 4th move without needing a real engine to search.
async function playLearnerCheckmateWin() {
  for (const uci of ["e2e4", "f1c4", "d1h5", "h5f7"]) {
    await act(async () => {
      (latestBoardProps().onMoveAttempt as (uci: string) => void)(uci);
      await Promise.resolve();
      await Promise.resolve();
    });
  }
  await waitFor(() =>
    expect(screen.getByTestId("practice-result").textContent).toBe(
      "Bạn đã thắng!",
    ),
  );
}

async function playAgainAndWaitReady() {
  fireEvent.click(screen.getByTestId("play-again-button"));
  await waitFor(() =>
    expect(screen.queryByTestId("practice-loading")).toBeNull(),
  );
}

it("suggests leveling up only once the learner has 3 wins in a row at this level (GWT-R009-06)", async () => {
  const onLevelUp = vi.fn();
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
      onLevelUp={onLevelUp}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));

  await playLearnerCheckmateWin();
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();
  expect(screen.getByTestId("practice-level-up-suggestion")).toBeTruthy();

  fireEvent.click(screen.getByTestId("stay-at-level-button"));
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();
  expect(onLevelUp).not.toHaveBeenCalled();
});

it("re-suggests only every 3 new consecutive wins, not on every win once the streak holds (GWT-R009-06, Lan 28/12)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));

  await playLearnerCheckmateWin(); // win 1
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin(); // win 2
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin(); // win 3
  expect(screen.getByTestId("practice-level-up-suggestion")).toBeTruthy();
  fireEvent.click(screen.getByTestId("stay-at-level-button"));

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin(); // win 4
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin(); // win 5
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin(); // win 6
  expect(screen.getByTestId("practice-level-up-suggestion")).toBeTruthy();
});

it("calls onLevelUp and dismisses the suggestion when the learner picks Lên mức kế (GWT-R009-06)", async () => {
  const onLevelUp = vi.fn();
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
      onLevelUp={onLevelUp}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));

  await playLearnerCheckmateWin();
  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();
  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();
  expect(screen.getByTestId("practice-level-up-suggestion")).toBeTruthy();

  fireEvent.click(screen.getByTestId("level-up-button"));
  expect(onLevelUp).toHaveBeenCalledOnce();
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();
});

it("hides Lên mức kế and shows the no-next-level banner when onLevelUp is not passed (GWT-R009-06, First Playable has 1 AI level)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));

  await playLearnerCheckmateWin();
  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();
  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();

  const suggestion = screen.getByTestId("practice-level-up-suggestion");
  expect(suggestion.textContent).toContain("Bạn chơi tốt ở mức này!");
  expect(suggestion.textContent).not.toContain("thử mức cao hơn");
  expect(screen.queryByTestId("level-up-button")).toBeNull();

  fireEvent.click(screen.getByTestId("stay-at-level-button"));
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();
});

it("resets the win streak on a loss, so 1 win after it doesn't suggest leveling up (GWT-R009-06)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));

  await playLearnerCheckmateWin();
  await playAgainAndWaitReady();
  fireEvent.click(screen.getByTestId("resign-button"));
  expect(screen.getByTestId("practice-result").textContent).toBe(
    "Bạn đã thua.",
  );

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();
});

it("resets the win streak on a draw too, so 1 win after it doesn't suggest leveling up (GWT-R009-06, Khoa #52 review)", async () => {
  render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));

  await playLearnerCheckmateWin();
  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();

  await playAgainAndWaitReady();
  fireEvent.click(screen.getByTestId("offer-draw-button"));
  expect(screen.getByTestId("practice-result").textContent).toBe("Ván cờ hòa.");

  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();
});

it("resets the win streak when the AI level changes, even mid-streak", async () => {
  const otherLevel: AiLevelConfig = { ...AI_LEVEL, id: "ai-level-2" };
  const { rerender } = render(
    <PracticeScreen
      aiLevel={AI_LEVEL}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
    />,
  );
  await waitFor(() => expect(capturedProps.length).toBeGreaterThan(0));

  await playLearnerCheckmateWin();
  await playAgainAndWaitReady();
  await playLearnerCheckmateWin();

  rerender(
    <PracticeScreen
      aiLevel={otherLevel}
      createWorker={createScriptedWorkerFactory([
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
        "e7e5",
        "b8c6",
        "g8f6",
      ])}
    />,
  );
  await waitFor(() =>
    expect(screen.queryByTestId("practice-loading")).toBeNull(),
  );

  await playLearnerCheckmateWin();
  expect(screen.queryByTestId("practice-level-up-suggestion")).toBeNull();
});
