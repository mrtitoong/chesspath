// Structural subset of DOM Worker: lets web pass a real Worker and tests pass a fake,
// without this package (used from Node too) depending on the "dom" lib.
export interface EngineWorker {
  postMessage(command: string): void;
  terminate(): void;
  onmessage: ((event: { data: string }) => void) | null;
}

export interface GoOptions {
  movetime?: number;
  depth?: number;
  multipv?: number;
  /** Hard timeout (TDD §8: level 1 = 2000, level 10 = 5000); past this, stop() is sent and the bestmove that follows is used. */
  timeoutMs: number;
}

export interface GoResult {
  bestMove: string;
}

interface PendingGo {
  resolve: (result: GoResult) => void;
  reject: (reason: Error) => void;
  timeoutHandle: ReturnType<typeof setTimeout>;
}

export class EngineAdapter {
  private worker: EngineWorker | null = null;
  private pendingInit: (() => void) | null = null;
  private pendingGo: PendingGo | null = null;
  private disposed = false;

  constructor(private readonly createWorker: () => EngineWorker) {}

  async init(): Promise<void> {
    if (this.worker) {
      throw new Error("EngineAdapter.init() called twice");
    }
    this.worker = this.createWorker();
    this.worker.onmessage = (event) => this.handleMessage(event.data);
    return new Promise((resolve) => {
      this.pendingInit = resolve;
      this.send("uci");
    });
  }

  setPosition(fen: string, moves: string[] = []): void {
    const movesSuffix = moves.length > 0 ? ` moves ${moves.join(" ")}` : "";
    this.send(`position fen ${fen}${movesSuffix}`);
  }

  go(options: GoOptions): Promise<GoResult> {
    if (this.pendingGo) {
      throw new Error("EngineAdapter.go() already has a search in flight");
    }
    if (options.multipv !== undefined) {
      this.send(`setoption name MultiPV value ${options.multipv}`);
    }
    const goCommand =
      options.depth !== undefined
        ? `go depth ${options.depth}`
        : `go movetime ${options.movetime ?? 1000}`;
    return new Promise((resolve, reject) => {
      const timeoutHandle = setTimeout(() => {
        this.send("stop");
      }, options.timeoutMs);
      this.pendingGo = { resolve, reject, timeoutHandle };
      this.send(goCommand);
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
    if (this.pendingGo) {
      clearTimeout(this.pendingGo.timeoutHandle);
      this.pendingGo.reject(
        new Error("EngineAdapter disposed while a search was in flight"),
      );
      this.pendingGo = null;
    }
    this.send("quit");
    this.worker?.terminate();
    this.worker = null;
  }

  private send(command: string): void {
    if (!this.worker) {
      throw new Error(
        "EngineAdapter has no active worker (call init() first, or it was disposed)",
      );
    }
    this.worker.postMessage(command);
  }

  private handleMessage(line: string): void {
    if (line === "uciok") {
      this.send("isready");
      return;
    }
    if (line === "readyok" && this.pendingInit) {
      const resolve = this.pendingInit;
      this.pendingInit = null;
      resolve();
      return;
    }
    if (line.startsWith("bestmove") && this.pendingGo) {
      const bestMove = line.split(" ")[1];
      const { resolve, timeoutHandle } = this.pendingGo;
      clearTimeout(timeoutHandle);
      this.pendingGo = null;
      resolve({ bestMove });
    }
  }
}
