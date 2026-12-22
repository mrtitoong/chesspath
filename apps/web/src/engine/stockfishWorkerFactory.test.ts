import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createStockfishWorker,
  prefetchStockfishAssets,
  STOCKFISH_JS_PATH,
  STOCKFISH_WASM_PATH,
} from "./stockfishWorkerFactory";

function createFakeCacheStorage(initiallyCached: string[] = []) {
  const stored = new Set(initiallyCached);
  const putCalls: string[] = [];
  const cache: Cache = {
    match: vi.fn(async (request: RequestInfo) => {
      const url = String(request);
      return stored.has(url) ? ({} as Response) : undefined;
    }),
    put: vi.fn(async (request: RequestInfo) => {
      const url = String(request);
      stored.add(url);
      putCalls.push(url);
    }),
  } as unknown as Cache;
  const cacheStorage: CacheStorage = {
    open: vi.fn(async () => cache),
  } as unknown as CacheStorage;
  return { cacheStorage, putCalls };
}

describe("prefetchStockfishAssets (B1b)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches and caches both the js and wasm assets when neither is cached yet", async () => {
    const { cacheStorage, putCalls } = createFakeCacheStorage();
    const fetchMock = vi.fn(async () => new Response("", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await prefetchStockfishAssets(cacheStorage);

    expect(fetchMock).toHaveBeenCalledWith(STOCKFISH_JS_PATH);
    expect(fetchMock).toHaveBeenCalledWith(STOCKFISH_WASM_PATH);
    expect(putCalls.sort()).toEqual(
      [STOCKFISH_JS_PATH, STOCKFISH_WASM_PATH].sort(),
    );
  });

  it("skips the network for an asset that is already cached", async () => {
    const { cacheStorage, putCalls } = createFakeCacheStorage([
      STOCKFISH_JS_PATH,
    ]);
    const fetchMock = vi.fn(async () => new Response("", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await prefetchStockfishAssets(cacheStorage);

    expect(fetchMock).not.toHaveBeenCalledWith(STOCKFISH_JS_PATH);
    expect(fetchMock).toHaveBeenCalledWith(STOCKFISH_WASM_PATH);
    expect(putCalls).toEqual([STOCKFISH_WASM_PATH]);
  });

  it("does not cache a failed fetch response", async () => {
    const { cacheStorage, putCalls } = createFakeCacheStorage();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 404 })),
    );

    await prefetchStockfishAssets(cacheStorage);

    expect(putCalls).toEqual([]);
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
