import { EngineAdapter } from "@chesspath/engine-adapter";
import {
  createStockfishWorker,
  prefetchStockfishAssets,
} from "./stockfishWorkerFactory";

/** TC-B1-01 (backlog §B1, docs/qa/test-plan-first-playable.md): readyok within this budget. */
export const ENGINE_INIT_TIMEOUT_MS = 10_000;

/**
 * Wires the real Stockfish Worker (B1b) into EngineAdapter (B1) and waits for
 * readyok before resolving (TC-B1-01: <= 10s). Caller owns the returned
 * adapter and must call dispose() when done with it (TC-B1-04).
 */
export async function createStockfishEngine(): Promise<EngineAdapter> {
  const adapter = new EngineAdapter(createStockfishWorker);
  await adapter.init(ENGINE_INIT_TIMEOUT_MS);
  return adapter;
}

/**
 * Warms the HTTP cache for the Stockfish assets while idle (e.g. on the
 * lesson screen) so a later createStockfishEngine() reads bytes from cache,
 * not network (TC-B1-03: practice game entry <= 1s). Optimization only: a
 * failed prefetch is swallowed so it never blocks navigation or surfaces an
 * unhandled rejection; createStockfishEngine() still works from the network.
 */
export function prefetchEngine(): void {
  void prefetchStockfishAssets().catch(() => {});
}
