// Structural subset of DOM Worker: lets web pass a real Worker and tests pass a fake,
// without this package (used from Node too) depending on the "dom" lib.
export interface EngineWorker {
  postMessage(command: string): void;
  terminate(): void;
  onmessage: ((event: { data: string }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

export class EngineTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EngineTimeoutError";
  }
}

type GoDepthOrMovetime =
  | { movetime: number; depth?: undefined }
  | { depth: number; movetime?: undefined };

export type GoOptions = GoDepthOrMovetime & {
  multipv?: number;
  /** Hard timeout (TDD §8: level 1 = 2000, level 10 = 5000); past this, stop() is sent and the bestmove that follows is used. */
  timeoutMs: number;
};

/** One MultiPV line (B3a): multipv is the engine's own rank, 1 = best. */
export interface MultiPvCandidate {
  multipv: number;
  move: string;
  scoreCp?: number;
  mate?: number;
}

export interface GoResult {
  bestMove: string | null;
  /** Present only when at least one "info ... pv ..." line was seen (B3a weakened selection needs these to pick among go({multipv})'s N candidates). Sorted ascending by multipv rank. */
  multipv?: MultiPvCandidate[];
}

/** Grace period after timeoutMs before settleGoOnDeadline() gives up on a late bestmove following stop(). */
export const GO_DEADLINE_GRACE_MS = 500;

interface PendingInit {
  resolve: () => void;
  reject: (reason: Error) => void;
  timeoutHandle: ReturnType<typeof setTimeout>;
}

interface PendingGo {
  resolve: (result: GoResult) => void;
  reject: (reason: Error) => void;
  timeoutHandle: ReturnType<typeof setTimeout>;
  /** Grace deadline (timeoutMs + GO_DEADLINE_GRACE_MS): if no bestmove even after stop, settle from the best candidate seen or time out. */
  deadlineHandle: ReturnType<typeof setTimeout>;
  /** Keyed by multipv rank; overwritten as deeper "info" lines refine each rank's pv. */
  candidates: Map<number, MultiPvCandidate>;
}

interface QueuedGo {
  options: GoOptions;
  resolve: (result: GoResult) => void;
  reject: (reason: Error) => void;
}

/** Parses one "info ... [multipv N] [score cp X | score mate X] ... pv MOVE ..." line. */
function parseMultiPvCandidate(infoLine: string): MultiPvCandidate | null {
  const tokens = infoLine.split(" ");
  const pvIndex = tokens.indexOf("pv");
  if (pvIndex === -1 || pvIndex + 1 >= tokens.length) {
    return null;
  }
  const move = tokens[pvIndex + 1];
  const multipvIndex = tokens.indexOf("multipv");
  const multipv = multipvIndex !== -1 ? Number(tokens[multipvIndex + 1]) : 1;
  if (Number.isNaN(multipv)) {
    // Malformed "multipv" token (PR #34 review, non-blocking item): ignore the
    // line rather than storing it under a NaN key in pendingGo.candidates.
    return null;
  }
  const scoreIndex = tokens.indexOf("score");
  let scoreCp: number | undefined;
  let mate: number | undefined;
  if (scoreIndex !== -1 && scoreIndex + 2 < tokens.length) {
    const kind = tokens[scoreIndex + 1];
    const value = Number(tokens[scoreIndex + 2]);
    if (kind === "cp") {
      scoreCp = value;
    } else if (kind === "mate") {
      mate = value;
    }
  }
  return { multipv, move, scoreCp, mate };
}

function sortedCandidates(
  candidates: Map<number, MultiPvCandidate>,
): MultiPvCandidate[] | undefined {
  if (candidates.size === 0) {
    return undefined;
  }
  return [...candidates.values()].sort((a, b) => a.multipv - b.multipv);
}

export class EngineAdapter {
  private worker: EngineWorker | null = null;
  private pendingInit: PendingInit | null = null;
  private pendingGo: PendingGo | null = null;
  private readonly goQueue: QueuedGo[] = [];
  private disposed = false;
  private deadlinedSearches = 0;

  constructor(private readonly createWorker: () => EngineWorker) {}

  /** initTimeoutMs comes from the caller's config (B1 AC: readyok ≤ 10s) — never hard-coded here. */
  async init(initTimeoutMs: number): Promise<void> {
    if (this.worker) {
      throw new Error("EngineAdapter.init() called twice");
    }
    this.worker = this.createWorker();
    this.worker.onmessage = (event) => this.handleMessage(event.data);
    this.worker.onerror = () =>
      this.handleWorkerError(
        new Error("EngineAdapter worker reported an error"),
      );
    return new Promise((resolve, reject) => {
      const timeoutHandle = setTimeout(() => {
        this.failInit(
          new EngineTimeoutError(
            "EngineAdapter.init() timed out waiting for readyok",
          ),
        );
      }, initTimeoutMs);
      this.pendingInit = { resolve, reject, timeoutHandle };
      this.send("uci");
    });
  }

  /** Sends immediately, even while a go() is in flight or queued — it does not wait its turn like go() does. Call stop() (or wait for the current go() to settle) first if the position must not change mid-search. */
  setPosition(fen: string, moves: string[] = []): void {
    const movesSuffix = moves.length > 0 ? ` moves ${moves.join(" ")}` : "";
    this.send(`position fen ${fen}${movesSuffix}`);
  }

  go(options: GoOptions): Promise<GoResult> {
    if (options.depth === undefined && options.movetime === undefined) {
      throw new Error("EngineAdapter.go() requires movetime or depth");
    }
    return new Promise((resolve, reject) => {
      if (this.pendingGo) {
        // TDD §8 command queue: a go() while one is in flight waits its turn
        // instead of throwing (fixes C11 draw-offer + fast turn change).
        this.goQueue.push({ options, resolve, reject });
        return;
      }
      this.startGo(options, resolve, reject);
    });
  }

  stop(): void {
    this.send("stop");
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    if (this.pendingInit) {
      clearTimeout(this.pendingInit.timeoutHandle);
      const { reject } = this.pendingInit;
      this.pendingInit = null;
      reject(new Error("EngineAdapter disposed while init() was pending"));
    }
    if (this.pendingGo) {
      this.settleGoReject(
        new Error("EngineAdapter disposed while a search was in flight"),
      );
    }
    for (const queued of this.goQueue) {
      queued.reject(
        new Error("EngineAdapter disposed while a search was queued"),
      );
    }
    this.goQueue.length = 0;
    if (this.worker) {
      // BUG-01 (Khoa review #63): dispose() must not call this.send("quit")
      // unconditionally -- failInit() already nulls this.worker when init()
      // times out or the worker errors, so a "Chơi lại" right after that
      // (startGame() -> dispose()) hit this.send() with no worker and threw
      // "EngineAdapter has no active worker", stranding the screen on
      // load-failed. Send "quit" via the worker directly, only when one
      // exists.
      this.worker.postMessage("quit");
      // Clear the handlers before terminate(): of the 4 message kinds a late
      // reply could be, only a late "uciok" would otherwise call send() from
      // inside handleMessage() (it reacts unconditionally, unlike
      // readyok/info/bestmove which check pendingInit/pendingGo, both already
      // cleared above) and throw -- from the old worker's own onmessage
      // callback, so only logged to console, never reaching the screen.
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.terminate();
    }
    this.worker = null;
  }

  private startGo(
    options: GoOptions,
    resolve: (result: GoResult) => void,
    reject: (reason: Error) => void,
  ): void {
    // Always (re)send MultiPV so a previous go()'s value never leaks into this one.
    this.send(`setoption name MultiPV value ${options.multipv ?? 1}`);
    const goCommand =
      options.depth !== undefined
        ? `go depth ${options.depth}`
        : `go movetime ${options.movetime}`;
    const timeoutHandle = setTimeout(() => {
      this.send("stop");
    }, options.timeoutMs);
    const deadlineHandle = setTimeout(() => {
      this.settleGoOnDeadline();
    }, options.timeoutMs + GO_DEADLINE_GRACE_MS);
    this.pendingGo = {
      resolve,
      reject,
      timeoutHandle,
      deadlineHandle,
      candidates: new Map(),
    };
    this.send(goCommand);
  }

  private settleGoResolve(result: GoResult): void {
    if (!this.pendingGo) {
      return;
    }
    clearTimeout(this.pendingGo.timeoutHandle);
    clearTimeout(this.pendingGo.deadlineHandle);
    const { resolve } = this.pendingGo;
    this.pendingGo = null;
    resolve(result);
    this.advanceQueue();
  }

  private settleGoReject(reason: Error): void {
    if (!this.pendingGo) {
      return;
    }
    clearTimeout(this.pendingGo.timeoutHandle);
    clearTimeout(this.pendingGo.deadlineHandle);
    const { reject } = this.pendingGo;
    this.pendingGo = null;
    reject(reason);
    this.advanceQueue();
  }

  /** Worker stayed silent even after stop() (hung/crashed): use the best pv seen, or time out. */
  private settleGoOnDeadline(): void {
    if (!this.pendingGo) {
      return;
    }
    const { candidates } = this.pendingGo;
    const bestMove = candidates.get(1)?.move ?? null;
    this.deadlinedSearches += 1;
    if (bestMove) {
      this.settleGoResolve({ bestMove, multipv: sortedCandidates(candidates) });
    } else {
      this.settleGoReject(
        new EngineTimeoutError(
          "EngineAdapter.go() timed out waiting for bestmove after stop",
        ),
      );
    }
  }

  private advanceQueue(): void {
    if (this.disposed) {
      return;
    }
    const next = this.goQueue.shift();
    if (next) {
      this.startGo(next.options, next.resolve, next.reject);
    }
  }

  private handleWorkerError(reason: Error): void {
    if (this.pendingInit) {
      this.failInit(reason);
    }
    if (this.pendingGo) {
      this.settleGoReject(reason);
    }
    for (const queued of this.goQueue) {
      queued.reject(reason);
    }
    this.goQueue.length = 0;
  }

  private failInit(reason: Error): void {
    if (!this.pendingInit) {
      return;
    }
    clearTimeout(this.pendingInit.timeoutHandle);
    const { reject } = this.pendingInit;
    this.pendingInit = null;
    if (this.worker) {
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.terminate();
    }
    this.worker = null;
    reject(reason);
  }

  private send(command: string): void {
    // Khoa review #63 non-blocker 5: tell "never called init()" apart from
    // "already disposed" -- go()/stop()/setPosition() after dispose() used
    // to throw the same "no active worker" message as calling them before
    // init(), which reads like a caller bug in both cases even though only
    // one of them is.
    if (this.disposed) {
      throw new Error("EngineAdapter disposed");
    }
    if (!this.worker) {
      throw new Error("EngineAdapter has no active worker (call init() first)");
    }
    this.worker.postMessage(command);
  }

  private handleMessage(line: string): void {
    if (line === "uciok") {
      this.send("isready");
      return;
    }
    if (line === "readyok" && this.pendingInit) {
      clearTimeout(this.pendingInit.timeoutHandle);
      const { resolve } = this.pendingInit;
      this.pendingInit = null;
      resolve();
      return;
    }
    if (this.deadlinedSearches > 0) {
      // Late info/bestmove from an abandoned search: discard it; its bestmove clears one slot.
      if (line.startsWith("bestmove")) {
        this.deadlinedSearches -= 1;
      }
      return;
    }
    if (line.startsWith("info ") && this.pendingGo) {
      const candidate = parseMultiPvCandidate(line);
      if (candidate) {
        this.pendingGo.candidates.set(candidate.multipv, candidate);
      }
      return;
    }
    if (line.startsWith("bestmove") && this.pendingGo) {
      const raw = line.split(" ")[1];
      this.settleGoResolve({
        bestMove: raw === "(none)" ? null : raw,
        multipv: sortedCandidates(this.pendingGo.candidates),
      });
    }
  }
}

export { moveSeed, selectWeakenedMove } from "./weakenedSelect";
export type { WeakenedLevelConfig } from "./weakenedSelect";
export { PracticeEngineError, PracticeSession } from "./practiceSession";
export type {
  AiLevelConfig,
  DrawOfferOutcome,
  PracticeEndReason,
  PracticeEngineErrorCode,
  PracticeMoveOutcome,
  PracticeOutcome,
  PracticeResult,
  PracticeSessionOptions,
  PracticeTurnError,
} from "./practiceSession";
