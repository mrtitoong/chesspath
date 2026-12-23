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

describe("createStockfishEngine (B1b)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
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
