import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EngineAdapter, type EngineWorker } from "./index";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

// Fake Stockfish worker: answers the UCI handshake, and answers "go" with
// "bestmove" only once the test tells it to (or once "stop" arrives), so
// tests can control timing precisely instead of depending on a real engine.
function createFakeWorker() {
  const sent: string[] = [];
  let bestMoveOnStop = "e2e4";
  const worker: EngineWorker = {
    postMessage: (command: string) => {
      sent.push(command);
      if (command === "uci") {
        worker.onmessage?.({ data: "uciok" });
      } else if (command === "isready") {
        worker.onmessage?.({ data: "readyok" });
      } else if (command === "stop") {
        worker.onmessage?.({ data: `bestmove ${bestMoveOnStop}` });
      }
    },
    terminate: vi.fn(),
    onmessage: null,
  };
  return {
    worker,
    sent,
    setBestMoveOnStop: (uci: string) => {
      bestMoveOnStop = uci;
    },
    emit: (line: string) => worker.onmessage?.({ data: line }),
  };
}

describe("EngineAdapter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs the UCI handshake (uci -> uciok -> isready -> readyok) on init", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);

    await adapter.init();

    expect(sent).toEqual(["uci", "isready"]);
  });

  it("sends position fen with moves appended", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    adapter.setPosition(START_FEN, ["e2e4", "e7e5"]);

    expect(sent.at(-1)).toBe(`position fen ${START_FEN} moves e2e4 e7e5`);
  });

  it("sends position fen with no moves suffix when none given", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    adapter.setPosition(START_FEN);

    expect(sent.at(-1)).toBe(`position fen ${START_FEN}`);
  });

  it("sets MultiPV before go when multipv is given, and resolves on bestmove", async () => {
    const { worker, sent, emit } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    const resultPromise = adapter.go({ depth: 3, multipv: 4, timeoutMs: 2000 });
    emit("bestmove g1f3 ponder g8f6");

    expect(sent.at(-2)).toBe("setoption name MultiPV value 4");
    expect(sent.at(-1)).toBe("go depth 3");
    await expect(resultPromise).resolves.toEqual({ bestMove: "g1f3" });
  });

  it("uses movetime when depth is not given", async () => {
    const { worker, sent, emit } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    const resultPromise = adapter.go({ movetime: 1500, timeoutMs: 2000 });
    emit("bestmove d2d4");

    expect(sent.at(-1)).toBe("go movetime 1500");
    await resultPromise;
  });

  // AC (TDD §8): "timeout cứng (mức 1: 2 s, mức 10: 5 s) -> nếu quá hạn gửi stop và dùng bestmove tốt nhất có."
  it("sends stop on hard timeout and resolves with the bestmove that follows", async () => {
    const { worker, sent, setBestMoveOnStop } = createFakeWorker();
    setBestMoveOnStop("c1g5");
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    const resultPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });
    // engine never emits bestmove on its own in this test; only the timeout should trigger stop
    expect(sent.includes("stop")).toBe(false);

    await vi.advanceTimersByTimeAsync(2000);

    expect(sent.at(-1)).toBe("stop");
    await expect(resultPromise).resolves.toEqual({ bestMove: "c1g5" });
  });

  it("forwards stop() directly", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    adapter.stop();

    expect(sent.at(-1)).toBe("stop");
  });

  // AC (backlog C2/B1): "Given dispose(), Then Worker bị terminate (không còn message)."
  it("dispose() sends quit, terminates the worker, and is idempotent", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    adapter.dispose();
    adapter.dispose();

    expect(sent.at(-1)).toBe("quit");
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it("dispose() rejects a search that was still in flight", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init();

    const resultPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });
    adapter.dispose();

    await expect(resultPromise).rejects.toThrow(/disposed/);
  });

  it("throws if a command is sent before init() or after dispose()", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);

    expect(() => adapter.stop()).toThrow(/no active worker/);

    await adapter.init();
    adapter.dispose();

    expect(() => adapter.stop()).toThrow(/no active worker/);
  });
});
