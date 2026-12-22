export const STOCKFISH_JS_PATH = "/engine/stockfish-19-lite-single.js";
export const STOCKFISH_WASM_PATH = "/engine/stockfish-19-lite-single.wasm";
const CACHE_NAME = "chesspath-engine-stockfish-19.0.1";

/** Warms Cache Storage so a later createStockfishWorker() reads bytes from cache, not network (TDD §9: cached readyok <= 1s). */
export async function prefetchStockfishAssets(
  cacheStorage: CacheStorage = caches,
): Promise<void> {
  const cache = await cacheStorage.open(CACHE_NAME);
  await Promise.all(
    [STOCKFISH_JS_PATH, STOCKFISH_WASM_PATH].map(async (path) => {
      if (await cache.match(path)) {
        return;
      }
      const response = await fetch(path);
      if (response.ok) {
        await cache.put(path, response);
      }
    }),
  );
}

/**
 * Worker factory for EngineAdapter (TDD §8, R-051 / PR #20): a DOM Worker
 * already satisfies EngineAdapter's structural EngineWorker shape, so no
 * adapter object is needed once that package exposes the type.
 */
export function createStockfishWorker(): Worker {
  return new Worker(STOCKFISH_JS_PATH);
}
