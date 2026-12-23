export const STOCKFISH_JS_PATH = "/engine/stockfish-19-lite-single.js";
export const STOCKFISH_WASM_PATH = "/engine/stockfish-19-lite-single.wasm";

/**
 * Warms the browser's HTTP cache for the Stockfish assets so a later
 * createStockfishWorker() reads bytes from cache, not network (TDD §9:
 * cached readyok <= 1s). Requires `/engine/*` to be served with
 * `Cache-Control: public, max-age=31536000, immutable` (file names are
 * already version-hashed); without that response header this fetch warms
 * nothing. Not Cache Storage: without a Service Worker, neither `new
 * Worker(path)` nor the `.wasm` fetch inside it reads from Cache Storage.
 * A Service Worker to serve engine assets from Cache Storage is C8.
 */
export async function prefetchStockfishAssets(): Promise<void> {
  await Promise.all(
    [STOCKFISH_JS_PATH, STOCKFISH_WASM_PATH].map((path) => fetch(path)),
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
