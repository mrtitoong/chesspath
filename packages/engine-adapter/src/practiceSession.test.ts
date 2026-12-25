import { describe, expect, it, vi } from "vitest";
import type { EngineWorker } from "./index";
import {
  PracticeEngineError,
  PracticeSession,
  type AiLevelConfig,
  type PracticeMoveOutcome,
} from "./practiceSession";
import type { WeakenedLevelConfig } from "./weakenedSelect";
import aiLevels from "../../../data/ai-levels.json";

/** Narrows a PracticeMoveOutcome for tests where the move is known to be legal. */
function expectApplied(
  outcome: PracticeMoveOutcome,
): Extract<PracticeMoveOutcome, { ok: true }> {
  if (!outcome.ok) {
    throw new Error(`expected a legal move but got: ${outcome.error.reason}`);
  }
  return outcome;
}

const LEVEL_1 = (
  aiLevels as Array<{ id: string; weakened: WeakenedLevelConfig }>
).find((level) => level.id === "ai-level-1")!.weakened;

const AI_LEVEL: AiLevelConfig = {
  schemaVersion: 1,
  id: "ai-level-1",
  tier: "weakened",
  alwaysAcceptDraw: true,
  timeoutMs: 2000,
  weakened: LEVEL_1,
};

/** Fake engine: on each "go ..." it emits one fixed candidate (scriptedMoves[call N]), then its bestmove. */
function createScriptedWorkerFactory(
  scriptedMoves: string[],
  tracker?: { alive: number },
): () => EngineWorker {
  let callIndex = 0;
  return (): EngineWorker => {
    if (tracker) tracker.alive += 1;
    const worker: EngineWorker = {
      postMessage: (command: string) => {
        if (command === "uci") {
          worker.onmessage?.({ data: "uciok" });
        } else if (command === "isready") {
          worker.onmessage?.({ data: "readyok" });
        } else if (command.startsWith("go ")) {
          if (callIndex >= scriptedMoves.length) {
            throw new Error(
              `scripted worker: unexpected go() call #${callIndex} (TC-C11-09/10: AI must not move after the game already ended)`,
            );
          }
          const move = scriptedMoves[callIndex];
          callIndex += 1;
          worker.onmessage?.({
            data: `info depth 1 multipv 1 score cp 0 pv ${move}`,
          });
          worker.onmessage?.({ data: `bestmove ${move}` });
        }
      },
      terminate: () => {
        if (tracker) tracker.alive -= 1;
      },
      onmessage: null,
      onerror: null,
    };
    return worker;
  };
}

/** Fake engine with a fixed MultiPV line set every call (mirrors weakenedSelect.test.ts's FIXED_CANDIDATES). */
function createConstantMultiPvWorkerFactory(): () => EngineWorker {
  const infoLines = [
    "info depth 1 multipv 1 score cp 60 pv e2e4",
    "info depth 1 multipv 2 score cp 45 pv d2d4",
    "info depth 1 multipv 3 score cp 20 pv g1f3",
    "info depth 1 multipv 4 score cp -10 pv b1c3",
  ];
  return (): EngineWorker => {
    const worker: EngineWorker = {
      postMessage: (command: string) => {
        if (command === "uci") {
          worker.onmessage?.({ data: "uciok" });
        } else if (command === "isready") {
          worker.onmessage?.({ data: "readyok" });
        } else if (command.startsWith("go ")) {
          for (const line of infoLines) {
            worker.onmessage?.({ data: line });
          }
          worker.onmessage?.({ data: "bestmove e2e4" });
        }
      },
      terminate: () => {},
      onmessage: null,
      onerror: null,
    };
    return worker;
  };
}

/**
 * Fake engine whose "go " calls do NOT answer synchronously: the test calls
 * respond() later to simulate a delayed engine reply, so it can inspect
 * session state (busy flag, result) while a search is still pending (PR #39
 * review, Khoa's probe worker).
 */
function createControllableWorkerFactory(): {
  createWorker: () => EngineWorker;
  respond: (infoLines: string[], bestmove: string) => void;
  stopCount: { value: number };
  goCount: { value: number };
} {
  let worker: EngineWorker;
  const stopCount = { value: 0 };
  const goCount = { value: 0 };
  const createWorker = (): EngineWorker => {
    worker = {
      postMessage: (command: string) => {
        if (command === "uci") {
          worker.onmessage?.({ data: "uciok" });
        } else if (command === "isready") {
          worker.onmessage?.({ data: "readyok" });
        } else if (command === "stop") {
          stopCount.value += 1;
        } else if (command.startsWith("go ")) {
          goCount.value += 1;
        }
        // "setoption"/"go "/"position" are intentionally left unanswered until respond() is called.
      },
      terminate: () => {},
      onmessage: null,
      onerror: null,
    };
    return worker;
  };
  const respond = (infoLines: string[], bestmove: string): void => {
    for (const line of infoLines) {
      worker.onmessage?.({ data: line });
    }
    worker.onmessage?.({ data: `bestmove ${bestmove}` });
  };
  return { createWorker, respond, stopCount, goCount };
}

describe("PracticeSession guards against overlapping moves while the AI is thinking (PR #39 review, Khoa)", () => {
  it("rejects an overlapping playLearnerMove() call while the AI is thinking, instead of applying it out of turn", async () => {
    const { createWorker, respond } = createControllableWorkerFactory();
    const session = new PracticeSession(createWorker, AI_LEVEL);
    await session.start(1000);

    const firstMove = session.playLearnerMove("e2e4");
    const overlapping = await session.playLearnerMove("e7e5");

    expect(overlapping).toEqual({
      ok: false,
      error: { kind: "ai-thinking", reason: expect.any(String) },
    });

    respond(["info depth 1 multipv 1 score cp 0 pv g8f6"], "g8f6");
    const outcome = expectApplied(await firstMove);

    // e7e5 was never applied: all 8 black pawns are still on their starting squares.
    expect(outcome.fen).toContain("pppppppp");
    expect(outcome.fen.split(" ")[1]).toBe("w");
    session.dispose();
  });
});

describe("PracticeSession resign()/offerDraw() while the AI is thinking (PR #39 review, Khoa)", () => {
  it("resign() stops the search, and the AI's late reply never overwrites the resignation", async () => {
    const { createWorker, respond, stopCount } =
      createControllableWorkerFactory();
    const session = new PracticeSession(createWorker, AI_LEVEL);
    await session.start(1000);

    const firstMove = session.playLearnerMove("e2e4");
    const result = session.resign();

    expect(result).toEqual({ outcome: "loss", reason: "resignation" });
    expect(stopCount.value).toBe(1);

    // Deliberately bogus (no pawn left to promote): proves the reply is
    // discarded before ever reaching applyUci(), not merely harmless.
    respond(["info depth 1 multipv 1 score cp -999 pv e7e8q"], "e7e8q");
    const outcome = expectApplied(await firstMove);

    expect(outcome.result).toEqual({ outcome: "loss", reason: "resignation" });
    expect(session.getResult()).toEqual({
      outcome: "loss",
      reason: "resignation",
    });
    session.dispose();
  });

  it("offerDraw() stops the search, and the AI's late reply never overwrites the draw", async () => {
    const { createWorker, respond, stopCount } =
      createControllableWorkerFactory();
    const session = new PracticeSession(createWorker, AI_LEVEL);
    await session.start(1000);

    const firstMove = session.playLearnerMove("e2e4");
    const drawOutcome = session.offerDraw();

    expect(drawOutcome).toEqual({
      accepted: true,
      result: { outcome: "draw", reason: "draw-offer" },
    });
    expect(stopCount.value).toBe(1);

    respond(["info depth 1 multipv 1 score cp 0 pv g8f6"], "g8f6");
    const outcome = expectApplied(await firstMove);

    expect(outcome.result).toEqual({ outcome: "draw", reason: "draw-offer" });
    session.dispose();
  });
});

describe("PracticeSession.playAiMove bestmove fallback / engine failure (PR #39 review, Khoa, TDD §8)", () => {
  it("plays the engine's bestmove when no MultiPV info lines were seen, instead of softlocking", async () => {
    const { createWorker, respond } = createControllableWorkerFactory();
    const session = new PracticeSession(createWorker, AI_LEVEL);
    await session.start(1000);

    const firstMove = session.playLearnerMove("e2e4");
    respond([], "g8f6");
    const outcome = expectApplied(await firstMove);

    expect(outcome.fen.split(" ")[1]).toBe("w");
    expect(outcome.result).toBeNull();
    session.dispose();
  });

  it("throws a PracticeEngineError (code practice.engine.noMove) when there is neither a bestmove nor MultiPV, and retryAiMove() recovers without softlocking", async () => {
    const { createWorker, respond } = createControllableWorkerFactory();
    const session = new PracticeSession(createWorker, AI_LEVEL);
    await session.start(1000);

    const firstMove = session.playLearnerMove("e2e4");
    respond([], "(none)");

    await expect(firstMove).rejects.toBeInstanceOf(PracticeEngineError);
    await expect(firstMove).rejects.toMatchObject({
      code: "practice.engine.noMove",
    });
    expect(session.getResult()).toBeNull();

    const retry = session.retryAiMove();
    respond(["info depth 1 multipv 1 score cp 0 pv g8f6"], "g8f6");
    const outcome = expectApplied(await retry);

    expect(outcome.fen.split(" ")[1]).toBe("w");
    session.dispose();
  });
});

describe("PracticeSession.retryAiMove guards (PR #39 re-review, Khoa probes D/E)", () => {
  it("probe D: rejects retryAiMove() while it is actually the learner's turn, instead of playing an AI move for the wrong side", async () => {
    const tracker = { alive: 0 };
    const session = new PracticeSession(
      createScriptedWorkerFactory([], tracker),
      AI_LEVEL,
    );
    await session.start(1000);

    // Default learnerColor "w": right after start(), it is the learner's
    // turn. If retryAiMove() were unguarded it would call playAiMove() and
    // the scripted worker (zero scripted moves) would throw on the
    // unexpected go() call - proving the AI never gets asked to move here.
    const outcome = await session.retryAiMove();

    expect(outcome).toEqual({
      ok: false,
      error: { kind: "not-your-turn", reason: expect.any(String) },
    });
    expect(session.fen.split(" ")[1]).toBe("w");
    session.dispose();
  });

  it("probe E: rejects an overlapping second retryAiMove() call while the first is still searching, instead of both calling go()", async () => {
    const { createWorker, respond, goCount } =
      createControllableWorkerFactory();
    const session = new PracticeSession(createWorker, AI_LEVEL);
    await session.start(1000);

    const firstMove = session.playLearnerMove("e2e4");
    respond([], "(none)");
    await expect(firstMove).rejects.toBeInstanceOf(PracticeEngineError);
    expect(session.getResult()).toBeNull();
    const goCountBeforeRetries = goCount.value;

    const retry1 = session.retryAiMove();
    const retry2 = session.retryAiMove();

    const overlapping = await retry2;
    expect(overlapping).toEqual({
      ok: false,
      error: { kind: "ai-thinking", reason: expect.any(String) },
    });
    // Only retry1 actually called go(): retry2 was rejected before reaching the engine.
    expect(goCount.value).toBe(goCountBeforeRetries + 1);

    respond(["info depth 1 multipv 1 score cp 0 pv g8f6"], "g8f6");
    const outcome = expectApplied(await retry1);

    expect(outcome.fen.split(" ")[1]).toBe("w");
    expect(goCount.value).toBe(goCountBeforeRetries + 1);
    session.dispose();
  });
});

describe("PracticeSession rule-based draw (GWT-R009-05, D4/ADR-003 'ván thường')", () => {
  it("auto-declares a draw by threefold repetition, without the learner claiming it", async () => {
    const session = new PracticeSession(
      createScriptedWorkerFactory(["e8e7", "e7e8", "e8e7", "e7e8"]),
      AI_LEVEL,
      { fen: "4k3/8/8/8/8/8/8/R3K3 w - - 0 1", gameSeed: 1 },
    );
    await session.start(1000);

    expect(
      expectApplied(await session.playLearnerMove("a1a2")).result,
    ).toBeNull();
    expect(
      expectApplied(await session.playLearnerMove("a2a1")).result,
    ).toBeNull();
    expect(
      expectApplied(await session.playLearnerMove("a1a2")).result,
    ).toBeNull();
    const last = expectApplied(await session.playLearnerMove("a2a1"));

    expect(last.result).toEqual({ outcome: "draw", reason: "repetition" });
    expect(session.getResult()).toEqual(last.result);
    session.dispose();
  });

  it("auto-declares a draw by the 50-move rule immediately after the learner's move, without needing the AI to move", async () => {
    // Scripted with zero moves: throws if the AI is ever asked to move, proving
    // the draw is declared before playAiMove() would otherwise run.
    const session = new PracticeSession(
      createScriptedWorkerFactory([]),
      AI_LEVEL,
      {
        fen: "4k3/8/8/8/8/8/8/R3K3 w - - 99 50",
        gameSeed: 1,
      },
    );
    await session.start(1000);

    const outcome = expectApplied(await session.playLearnerMove("a1a2"));

    expect(outcome.result).toEqual({ outcome: "draw", reason: "fifty-move" });
    session.dispose();
  });
});

describe("PracticeSession.offerDraw (GWT-R009-07)", () => {
  it("ends the game as a draw synchronously when the AI level always accepts, even before any move is played", async () => {
    const session = new PracticeSession(
      createScriptedWorkerFactory([]),
      AI_LEVEL,
    );
    await session.start(1000);

    // offerDraw() is not async: settling with no engine round-trip trivially
    // meets the "<=1s" budget (TC-C11-11/TC-C11-11b).
    const outcome = session.offerDraw();

    expect(outcome).toEqual({
      accepted: true,
      result: { outcome: "draw", reason: "draw-offer" },
    });
    expect(session.getResult()).toEqual(
      outcome.accepted ? outcome.result : null,
    );
    session.dispose();
  });

  it("declines (game continues) rather than ending or throwing, when the AI level does not always accept draws (Lan 25/12, core-loop.md §4.6)", async () => {
    const declineLevel: AiLevelConfig = {
      ...AI_LEVEL,
      alwaysAcceptDraw: false,
    };
    const session = new PracticeSession(
      createScriptedWorkerFactory([]),
      declineLevel,
    );
    await session.start(1000);

    const outcome = session.offerDraw();

    expect(outcome).toEqual({ accepted: false });
    expect(session.getResult()).toBeNull();
    session.dispose();
  });
});

describe("PracticeSession.resign (TC-C11-10)", () => {
  it("ends the game immediately as a learner loss without contacting the engine", async () => {
    const session = new PracticeSession(
      createScriptedWorkerFactory([]),
      AI_LEVEL,
    );
    await session.start(1000);

    const result = session.resign();

    expect(result).toEqual({ outcome: "loss", reason: "resignation" });
    session.dispose();
  });
});

describe("PracticeSession checkmate ends the game immediately (TC-C11-09)", () => {
  it("ends as a learner win right after the learner's own mating move, without an extra AI move", async () => {
    const session = new PracticeSession(
      createScriptedWorkerFactory([]),
      AI_LEVEL,
      { fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1" },
    );
    await session.start(1000);

    const outcome = expectApplied(await session.playLearnerMove("h1h8"));

    expect(outcome.result).toEqual({ outcome: "win", reason: "checkmate" });
    session.dispose();
  });

  it("ends as a learner loss once the AI delivers mate on its reply", async () => {
    const session = new PracticeSession(
      createScriptedWorkerFactory(["h1h8"]),
      AI_LEVEL,
      { fen: "K7/8/1k6/6P1/8/8/8/7r w - - 0 1" },
    );
    await session.start(1000);

    const outcome = expectApplied(await session.playLearnerMove("g5g6"));

    expect(outcome.result).toEqual({ outcome: "loss", reason: "checkmate" });
    session.dispose();
  });
});

describe("PracticeSession illegal moves", () => {
  it("rejects an illegal learner move without ending the game", async () => {
    const session = new PracticeSession(
      createScriptedWorkerFactory([]),
      AI_LEVEL,
    );
    await session.start(1000);

    const outcome = await session.playLearnerMove("e2e5");

    expect(outcome.ok).toBe(false);
    expect(session.getResult()).toBeNull();
    session.dispose();
  });
});

describe("PracticeSession Worker lifecycle (TC-C11-07, R-051)", () => {
  it("disposes its engine Worker cleanly across 20 create/destroy cycles, leaving none alive", async () => {
    const tracker = { alive: 0 };
    const createWorker = createScriptedWorkerFactory([], tracker);

    for (let cycle = 0; cycle < 20; cycle += 1) {
      const session = new PracticeSession(createWorker, AI_LEVEL);
      await session.start(1000);
      expect(tracker.alive).toBe(1);
      session.dispose();
      expect(tracker.alive).toBe(0);
    }
  });
});

describe("PracticeSession AI move timing (GWT-R009-02, dev console for B2)", () => {
  it("logs each AI move's elapsed time to the dev console", async () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    const session = new PracticeSession(
      createScriptedWorkerFactory(["e2e4"]),
      AI_LEVEL,
      { learnerColor: "b" },
    );

    await session.start(1000);

    // calls[0] is start()'s own gameSeed log (PR #39 review, Khoa); the AI move log follows it.
    expect(debugSpy).toHaveBeenCalledTimes(2);
    expect(debugSpy.mock.calls[1]?.[0]).toMatch(/ply=1/);
    expect(debugSpy.mock.calls[1]?.[0]).toMatch(/elapsedMs=\d+/);
    debugSpy.mockRestore();
    session.dispose();
  });

  it("logs the gameSeed once at start(), and exposes it via the public gameSeed field", async () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    const session = new PracticeSession(
      createScriptedWorkerFactory([]),
      AI_LEVEL,
      { gameSeed: 4242 },
    );

    await session.start(1000);

    expect(session.gameSeed).toBe(4242);
    expect(debugSpy).toHaveBeenCalledTimes(1);
    expect(debugSpy.mock.calls[0]?.[0]).toMatch(/gameSeed=4242/);
    debugSpy.mockRestore();
    session.dispose();
  });
});

describe("PracticeSession per-game seed (PR #34 review, Khoa)", () => {
  it("replays identically across two sessions given the same explicit gameSeed", async () => {
    const createWorker = createConstantMultiPvWorkerFactory();
    const sessionA = new PracticeSession(createWorker, AI_LEVEL, {
      learnerColor: "b",
      gameSeed: 2026,
    });
    const sessionB = new PracticeSession(createWorker, AI_LEVEL, {
      learnerColor: "b",
      gameSeed: 2026,
    });

    await sessionA.start(1000);
    await sessionB.start(1000);

    expect(sessionA.fen).toBe(sessionB.fen);
    sessionA.dispose();
    sessionB.dispose();
  });
});

// Validated once against chess.js directly (not re-derived from guesswork) before
// writing these tests, per studio rule 6 ("có bằng chứng, không đoán"):
//   - "k7/8/1K6/8/8/8/8/7R w - - 0 1" + h1h8 -> isCheckmate() === true
//   - "K7/8/1k6/6P1/8/8/8/7r w - - 0 1" + g5g6, h1h8 -> isCheckmate() === true
//   - the a1a2/e8e7 shuffle from "4k3/8/8/8/8/8/8/R3K3 w - - 0 1" returns to the
//     start position for the 3rd time after exactly 8 plies
//   - "4k3/8/8/8/8/8/8/R3K3 w - - 99 50" + a1a2 -> halfmove clock becomes 100
