import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EngineAdapter,
  EngineTimeoutError,
  GO_DEADLINE_GRACE_MS,
  type EngineWorker,
} from "./index";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const INIT_TIMEOUT_MS = 10_000; // B1 AC: readyok <= 10s, passed in by the caller's config.

// Fake Stockfish worker: answers the UCI handshake, and answers "go" with
// "bestmove" only once the test tells it to (or once "stop" arrives), so
// tests can control timing precisely instead of depending on a real engine.
function createFakeWorker(options: { replyToStop?: boolean } = {}) {
  const replyToStop = options.replyToStop ?? true;
  const sent: string[] = [];
  let bestMoveOnStop = "e2e4";
  const worker: EngineWorker = {
    postMessage: (command: string) => {
      sent.push(command);
      if (command === "uci") {
        worker.onmessage?.({ data: "uciok" });
      } else if (command === "isready") {
        worker.onmessage?.({ data: "readyok" });
      } else if (command === "stop" && replyToStop) {
        worker.onmessage?.({ data: `bestmove ${bestMoveOnStop}` });
      }
    },
    terminate: vi.fn(),
    onmessage: null,
    onerror: null,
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

    await adapter.init(INIT_TIMEOUT_MS);

    expect(sent).toEqual(["uci", "isready"]);
  });

  it("sends position fen with moves appended", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    adapter.setPosition(START_FEN, ["e2e4", "e7e5"]);

    expect(sent.at(-1)).toBe(`position fen ${START_FEN} moves e2e4 e7e5`);
  });

  it("sends position fen with no moves suffix when none given", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    adapter.setPosition(START_FEN);

    expect(sent.at(-1)).toBe(`position fen ${START_FEN}`);
  });

  it("sets MultiPV before go when multipv is given, and resolves on bestmove", async () => {
    const { worker, sent, emit } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const resultPromise = adapter.go({ depth: 3, multipv: 4, timeoutMs: 2000 });
    emit("bestmove g1f3 ponder g8f6");

    expect(sent.at(-2)).toBe("setoption name MultiPV value 4");
    expect(sent.at(-1)).toBe("go depth 3");
    await expect(resultPromise).resolves.toEqual({ bestMove: "g1f3" });
  });

  // B3a: the weakened-level selector picks among go({multipv})'s N candidates,
  // so GoResult must expose them (rank, move, score), not just the top bestmove.
  it("exposes all MultiPV candidates sorted by rank, including a mate score", async () => {
    const { worker, emit } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const resultPromise = adapter.go({ depth: 5, multipv: 3, timeoutMs: 2000 });
    emit("info depth 5 multipv 2 score cp -40 pv g8f6 b1c3");
    emit("info depth 5 multipv 1 score mate 3 pv d1h5 g7g6");
    emit("info depth 5 multipv 3 score cp -200 pv b8c6 b1c3 a7a6");
    emit("bestmove d1h5");

    await expect(resultPromise).resolves.toEqual({
      bestMove: "d1h5",
      multipv: [
        { multipv: 1, move: "d1h5", mate: 3 },
        { multipv: 2, move: "g8f6", scoreCp: -40 },
        { multipv: 3, move: "b8c6", scoreCp: -200 },
      ],
    });
  });

  it("uses movetime when depth is not given", async () => {
    const { worker, sent, emit } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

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
    await adapter.init(INIT_TIMEOUT_MS);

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
    await adapter.init(INIT_TIMEOUT_MS);

    adapter.stop();

    expect(sent.at(-1)).toBe("stop");
  });

  // AC (backlog C2/B1): "Given dispose(), Then Worker bị terminate (không còn message)."
  it("dispose() sends quit, terminates the worker, and is idempotent", async () => {
    const { worker, sent } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    adapter.dispose();
    adapter.dispose();

    expect(sent.at(-1)).toBe("quit");
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  // Khoa review #63 non-blocker 4: a late "uciok" is the one message handleMessage()
  // reacts to unconditionally (readyok/info/bestmove all check pendingInit/pendingGo,
  // already cleared by dispose()), so without clearing onmessage first it could still
  // call send() and throw -- from the worker's own onmessage callback, so only logged
  // to console, never reaching the screen. This is not BUG-01's actual symptom (see
  // the "init() timed out" / "worker reports onerror" tests below for that).
  it("ignores a late uciok that arrives from the worker after dispose(), instead of throwing", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    adapter.dispose();

    expect(() => worker.onmessage?.({ data: "uciok" })).not.toThrow();
  });

  // BUG-01 (Khoa review #63, root cause): init() timing out (or the worker
  // erroring, below) makes failInit() null this.worker. "Chơi lại" then calls
  // startGame() -> dispose() on that same session, which used to call
  // this.send("quit") unconditionally and throw "no active worker", stranding
  // the UI on load-failed instead of letting a retry start a fresh session.
  it("dispose() does not throw after init() timed out", async () => {
    // A worker that never replies to "uci", unlike createFakeWorker(), so the
    // handshake hangs and the init timeout is what settles it.
    const worker: EngineWorker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: null,
      onerror: null,
    };
    const adapter = new EngineAdapter(() => worker);
    const initPromise = adapter.init(INIT_TIMEOUT_MS);
    const assertion = expect(initPromise).rejects.toThrow(EngineTimeoutError);

    await vi.advanceTimersByTimeAsync(INIT_TIMEOUT_MS);
    await assertion;

    expect(() => adapter.dispose()).not.toThrow();
  });

  it("dispose() does not throw after the worker reported onerror during init()", async () => {
    const worker: EngineWorker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: null,
      onerror: null,
    };
    const adapter = new EngineAdapter(() => worker);
    const initPromise = adapter.init(INIT_TIMEOUT_MS);

    worker.onerror?.({ message: "boom" });

    await expect(initPromise).rejects.toThrow(
      "EngineAdapter worker reported an error",
    );
    expect(() => adapter.dispose()).not.toThrow();
  });

  it("dispose() rejects a search that was still in flight", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const resultPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });
    adapter.dispose();

    await expect(resultPromise).rejects.toThrow(/disposed/);
  });

  it("throws 'no active worker' if a command is sent before init()", () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);

    expect(() => adapter.stop()).toThrow(/no active worker/);
  });

  // Khoa review #63 non-blocker 5: go()/stop()/setPosition() after dispose()
  // used to throw the same "no active worker" message as calling them
  // before init() ever ran, which reads like a caller bug either way even
  // though only one of them is -- dispose() is a normal, expected lifecycle
  // state (e.g. PracticeScreen's unmount cleanup racing a late command).
  it("throws 'EngineAdapter disposed' when stop() is called after dispose()", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);
    adapter.dispose();

    expect(() => adapter.stop()).toThrow("EngineAdapter disposed");
  });

  it("throws 'EngineAdapter disposed' when setPosition() is called after dispose()", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);
    adapter.dispose();

    expect(() => adapter.setPosition(START_FEN)).toThrow(
      "EngineAdapter disposed",
    );
  });

  it("rejects with 'EngineAdapter disposed' when go() is called after dispose()", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);
    adapter.dispose();

    const resultPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });

    await expect(resultPromise).rejects.toThrow("EngineAdapter disposed");
  });

  // CHANGES_REQUESTED #1: worker ignores stop (hung/crashed) -> second deadline
  // (timeoutMs + GO_DEADLINE_GRACE_MS) settles from the last "info ... pv ..."
  // seen, instead of hanging forever (violates "0 softlock").
  it("settles from the last pv line when the worker ignores stop", async () => {
    const { worker, emit } = createFakeWorker({ replyToStop: false });
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const resultPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });
    emit("info depth 10 score cp 20 pv g1f3 g8f6 b1c3");

    await vi.advanceTimersByTimeAsync(2000); // hard timeout: sends stop, worker stays silent
    await vi.advanceTimersByTimeAsync(GO_DEADLINE_GRACE_MS); // grace deadline

    await expect(resultPromise).resolves.toEqual({
      bestMove: "g1f3",
      multipv: [{ multipv: 1, move: "g1f3", scoreCp: 20 }],
    });
  });

  it("rejects with EngineTimeoutError when the worker ignores stop and never sent a pv", async () => {
    const { worker } = createFakeWorker({ replyToStop: false });
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const resultPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });
    const assertion =
      expect(resultPromise).rejects.toBeInstanceOf(EngineTimeoutError);

    await vi.advanceTimersByTimeAsync(2000 + GO_DEADLINE_GRACE_MS);

    await assertion;
  });

  // CHANGES_REQUESTED #2: init() must not hang forever if uciok/readyok never arrives,
  // and a Worker error (bad /engine/ path, wasm failure) must reject it too.
  it("rejects init() with EngineTimeoutError when readyok never arrives", async () => {
    const worker: EngineWorker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: null,
      onerror: null,
    };
    const adapter = new EngineAdapter(() => worker);

    const initPromise = adapter.init(INIT_TIMEOUT_MS);
    const assertion =
      expect(initPromise).rejects.toBeInstanceOf(EngineTimeoutError);
    await vi.advanceTimersByTimeAsync(INIT_TIMEOUT_MS);

    await assertion;
  });

  it("rejects init() when the worker reports an error", async () => {
    // Deliberately no handshake auto-reply here: a worker that fails outright
    // (bad /engine/ path, wasm init failure) never gets as far as "uciok".
    const worker: EngineWorker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: null,
      onerror: null,
    };
    const adapter = new EngineAdapter(() => worker);

    const initPromise = adapter.init(INIT_TIMEOUT_MS);
    worker.onerror?.({ message: "boom" });

    await expect(initPromise).rejects.toThrow(/worker reported an error/);
  });

  // Re-review (bef1f5d -> new): init() failure left the worker un-terminated, so retrying init() always hit "called twice".
  it("terminates and clears the worker on init() timeout, so init() can be called again", async () => {
    const hangingWorker: EngineWorker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: null,
      onerror: null,
    };
    const { worker: workingWorker } = createFakeWorker();
    let createCount = 0;
    const adapter = new EngineAdapter(() => {
      createCount += 1;
      return createCount === 1 ? hangingWorker : workingWorker;
    });

    const firstInit = adapter.init(INIT_TIMEOUT_MS);
    const firstAssertion =
      expect(firstInit).rejects.toBeInstanceOf(EngineTimeoutError);
    await vi.advanceTimersByTimeAsync(INIT_TIMEOUT_MS);
    await firstAssertion;

    expect(hangingWorker.terminate).toHaveBeenCalledTimes(1);
    await expect(adapter.init(INIT_TIMEOUT_MS)).resolves.toBeUndefined();
  });

  // CHANGES_REQUESTED #3 (bug S2, Hà): dispose() while init() is still pending must
  // settle pendingInit instead of leaving it hanging forever.
  it("dispose() rejects a pending init() instead of leaving it hanging", async () => {
    const worker: EngineWorker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: null,
      onerror: null,
    };
    const adapter = new EngineAdapter(() => worker);

    const initPromise = adapter.init(INIT_TIMEOUT_MS);
    adapter.dispose();

    await expect(initPromise).rejects.toThrow(/disposed/);
  });

  // CHANGES_REQUESTED #4: stop() then go() right before bestmove returns must queue,
  // not throw "already has a search in flight" (hit by C11's draw-offer stop + fast turn change).
  it("queues a go() issued while one is still in flight, instead of throwing", async () => {
    const { worker, sent, emit } = createFakeWorker({ replyToStop: false });
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const firstPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });
    adapter.stop();

    let secondPromise: ReturnType<typeof adapter.go> | undefined;
    expect(() => {
      secondPromise = adapter.go({ movetime: 1000, timeoutMs: 2000 });
    }).not.toThrow();

    emit("bestmove e2e4"); // settles the first go(); the queued one can now start
    expect(sent.at(-1)).toBe("go movetime 1000");
    emit("bestmove e7e5");

    await expect(firstPromise).resolves.toEqual({ bestMove: "e2e4" });
    await expect(secondPromise).resolves.toEqual({ bestMove: "e7e5" });
  });

  // CHANGES_REQUESTED #5: "(none)" (checkmate/stalemate) must come back as bestMove: null,
  // not as a literal move string.
  it("resolves bestMove: null when the engine reports bestmove (none)", async () => {
    const { worker, emit } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const resultPromise = adapter.go({ depth: 3, timeoutMs: 2000 });
    emit("bestmove (none)");

    await expect(resultPromise).resolves.toEqual({ bestMove: null });
  });

  // CHANGES_REQUESTED #6: go() requires movetime or depth (no hard-coded default),
  // and MultiPV resets to 1 when a call omits multipv so a previous value never leaks.
  it("throws synchronously if go() is given neither movetime nor depth", async () => {
    const { worker } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    expect(() =>
      adapter.go({ timeoutMs: 2000 } as unknown as Parameters<
        EngineAdapter["go"]
      >[0]),
    ).toThrow(/requires movetime or depth/);
  });

  // Re-review (bef1f5d -> new): a late bestmove for a deadline-abandoned search was resolving the next queued go() instead of being discarded.
  it("ignores a late bestmove from a deadline-abandoned search instead of resolving the next queued go()", async () => {
    const { worker, emit } = createFakeWorker({ replyToStop: false });
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const firstPromise = adapter.go({ movetime: 2000, timeoutMs: 2000 });
    const firstAssertion =
      expect(firstPromise).rejects.toBeInstanceOf(EngineTimeoutError);
    const secondPromise = adapter.go({ movetime: 1000, timeoutMs: 2000 }); // queued

    await vi.advanceTimersByTimeAsync(2000); // hard timeout: stop sent, worker ignores it
    await vi.advanceTimersByTimeAsync(GO_DEADLINE_GRACE_MS); // grace deadline: first rejects, second starts
    await firstAssertion;

    emit("bestmove a2a3"); // the abandoned first search's bestmove, arriving late

    let secondSettled = false;
    secondPromise.finally(() => (secondSettled = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(secondSettled).toBe(false);

    emit("bestmove e7e5");
    await expect(secondPromise).resolves.toEqual({ bestMove: "e7e5" });
  });

  it("resets MultiPV to 1 when a later go() omits multipv", async () => {
    const { worker, sent, emit } = createFakeWorker();
    const adapter = new EngineAdapter(() => worker);
    await adapter.init(INIT_TIMEOUT_MS);

    const first = adapter.go({ depth: 3, multipv: 4, timeoutMs: 2000 });
    emit("bestmove g1f3");
    await first;

    const second = adapter.go({ depth: 3, timeoutMs: 2000 });
    expect(sent.at(-2)).toBe("setoption name MultiPV value 1");
    emit("bestmove b1c3");
    await second;
  });
});
