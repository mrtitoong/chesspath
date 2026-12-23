import type { EngineWorker } from "@chesspath/engine-adapter";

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
 *
 * Rejects if a fetch fails or responds non-ok: the body must be read in
 * full (the 1.8 MB wasm otherwise risks being dropped mid-download when the
 * Response is garbage-collected, leaving it only partially cached). This is
 * only a warm-up optimization, so callers should catch and ignore the
 * rejection rather than block on it.
 */
export async function prefetchStockfishAssets(): Promise<void> {
  await Promise.all(
    [STOCKFISH_JS_PATH, STOCKFISH_WASM_PATH].map(async (path) => {
      const response = await fetch(path);
      if (!response.ok) {
        throw new Error(
          `prefetchStockfishAssets: ${path} responded ${response.status}`,
        );
      }
      await response.arrayBuffer();
    }),
  );
}

/**
 * Worker factory for EngineAdapter (TDD §8, R-051 / PR #20): a DOM Worker's
 * runtime shape already satisfies EngineWorker (postMessage/terminate/
 * onmessage/onerror); the cast is only needed because DOM's MessageEvent is
 * wider than the structural event type EngineAdapter declares.
 */
export function createStockfishWorker(): EngineWorker {
  return new Worker(STOCKFISH_JS_PATH) as unknown as EngineWorker;
}
