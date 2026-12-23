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

  it("reads the full response body so a large asset isn't left only partially cached", async () => {
    const arrayBufferMock = vi.fn(async () => new ArrayBuffer(0));
    const fetchMock = vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          arrayBuffer: arrayBufferMock,
        }) as unknown as Response,
    );
    vi.stubGlobal("fetch", fetchMock);

    await prefetchStockfishAssets();

    expect(arrayBufferMock).toHaveBeenCalledTimes(2);
  });

  it("rejects when a fetch responds non-ok", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(prefetchStockfishAssets()).rejects.toThrow(/404/);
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
