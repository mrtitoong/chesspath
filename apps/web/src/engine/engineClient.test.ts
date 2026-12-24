import { afterEach, describe, expect, it, vi } from "vitest";
import { createStockfishEngine, prefetchEngine } from "./engineClient";
import { STOCKFISH_JS_PATH } from "./stockfishWorkerFactory";

class FakeStockfishWorker {
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: ((event: { message?: string }) => void) | null = null;
  postMessage(command: string): void {
    queueMicrotask(() => {
      if (command === "uci") this.onmessage?.({ data: "uciok" });
      if (command === "isready") this.onmessage?.({ data: "readyok" });
    });
  }
  terminate(): void {}
}

// Never replies to "uci"/"isready" at all (simulates a wasm init failure or a
// bad /engine/ path): readyok never arrives.
class SilentStockfishWorker {
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: ((event: { message?: string }) => void) | null = null;
  terminate = vi.fn();
  postMessage(): void {}
}

describe("createStockfishEngine (B1b)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    // PR #34 review (Khoa, non-blocking): restore real timers here too, not just
    // inline at the end of the fake-timers test, so a failure before that line
    // can't leak fake timers into later tests.
    vi.useRealTimers();
  });

  it("wires the real Stockfish Worker into EngineAdapter and resolves once readyok arrives", async () => {
    const WorkerCtor = vi.fn(function () {
      return new FakeStockfishWorker();
    });
    vi.stubGlobal("Worker", WorkerCtor);

    const engine = await createStockfishEngine();
    engine.dispose();

    expect(WorkerCtor).toHaveBeenCalledWith(STOCKFISH_JS_PATH);
  });

  // Khoa's non-blocking review item from PR #31: a Worker that never answers
  // the handshake must reject createStockfishEngine() and still be terminated
  // (no leaked Worker on an init failure).
  it("rejects and terminates the worker when readyok never arrives", async () => {
    vi.useFakeTimers();
    const worker = new SilentStockfishWorker();
    vi.stubGlobal(
      "Worker",
      vi.fn(function () {
        return worker;
      }),
    );

    const enginePromise = createStockfishEngine();
    const assertion = expect(enginePromise).rejects.toThrow(/readyok/);
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;

    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });
});

describe("prefetchEngine (B1b)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not throw or leave an unhandled rejection when the underlying prefetch fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );

    expect(() => prefetchEngine()).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
});
