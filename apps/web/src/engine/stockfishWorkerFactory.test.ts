import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createStockfishWorker,
  prefetchStockfishAssets,
  STOCKFISH_JS_PATH,
  STOCKFISH_WASM_PATH,
} from "./stockfishWorkerFactory";

describe("prefetchStockfishAssets (B1b)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("warms the HTTP cache by fetching both the js and wasm assets directly, not via Cache Storage", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await prefetchStockfishAssets();

    expect(fetchMock).toHaveBeenCalledWith(STOCKFISH_JS_PATH);
    expect(fetchMock).toHaveBeenCalledWith(STOCKFISH_WASM_PATH);
  });
});

describe("createStockfishWorker (B1b)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("constructs a Worker pointed at the static /engine/ script, never a bundled import", () => {
    const WorkerCtor = vi.fn(function FakeWorker(this: object) {
      return this;
    });
    vi.stubGlobal("Worker", WorkerCtor);

    const worker = createStockfishWorker();

    expect(WorkerCtor).toHaveBeenCalledWith(STOCKFISH_JS_PATH);
    expect(worker).toBeInstanceOf(WorkerCtor);
  });
});
