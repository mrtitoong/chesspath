// @vitest-environment jsdom
//
// jsdom has no working SVG transform API (`SVGElement.createSVGTransform` is
// missing), so cm-chessboard's real renderer throws if mounted here. Actual
// rendered pixels / taps / drags are covered by the Playwright suite instead
// (see backlog C2: "Playwright cho chạm/kéo"). These tests mock the library
// and verify BoardView's own prop-wiring and cleanup contract.
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { BoardAnnotation } from "./types";

const { instances, MockBoard } = vi.hoisted(() => {
  // The real cm-chessboard sets `this.state = undefined` in destroy(), so
  // isMoveInputEnabled()/isSquareSelectEnabled() (both read `this.state...`)
  // throw if called afterwards. Mirrored here so a regression like S1-A
  // (calling them on an already-destroyed board) fails the test instead of
  // silently passing against a mock that never throws.
  class MockBoard {
    props: Record<string, unknown>;
    destroyed = false;
    destroy = vi.fn(() => {
      this.destroyed = true;
    });
    setPosition = vi.fn();
    setOrientation = vi.fn();
    getPiece = vi.fn();
    enableMoveInput = vi.fn();
    disableMoveInput = vi.fn();
    isMoveInputEnabled = vi.fn(() => {
      if (this.destroyed) {
        throw new TypeError(
          "Cannot read properties of undefined (reading 'inputWhiteEnabled')",
        );
      }
      return false;
    });
    enableSquareSelect = vi.fn();
    disableSquareSelect = vi.fn();
    isSquareSelectEnabled = vi.fn(() => {
      if (this.destroyed) {
        throw new TypeError(
          "Cannot read properties of undefined (reading 'inputBlackEnabled')",
        );
      }
      return false;
    });
    showPromotionDialog = vi.fn();
    addArrow = vi.fn();
    removeArrows = vi.fn();
    addMarker = vi.fn();
    removeMarkers = vi.fn();
    constructor(_context: unknown, props: Record<string, unknown>) {
      this.props = props;
      instances.push(this);
    }
  }
  return { instances: [] as MockBoard[], MockBoard };
});

vi.mock("cm-chessboard/src/Chessboard.js", () => ({
  Chessboard: MockBoard,
  COLOR: { white: "w", black: "b" },
  INPUT_EVENT_TYPE: {
    moveInputStarted: "moveInputStarted",
    movingOverSquare: "movingOverSquare",
    validateMoveInput: "validateMoveInput",
    moveInputCanceled: "moveInputCanceled",
    moveInputFinished: "moveInputFinished",
  },
  POINTER_EVENTS: { pointerdown: "pointerdown" },
}));
vi.mock("cm-chessboard/src/extensions/arrows/Arrows.js", () => ({
  Arrows: class {},
  ARROW_TYPE: {
    success: "success",
    danger: "danger",
    info: "info",
    warning: "warning",
  },
}));
vi.mock("cm-chessboard/src/extensions/markers/Markers.js", () => ({
  Markers: class {},
}));
vi.mock(
  "cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js",
  () => ({
    PromotionDialog: class {},
    PROMOTION_DIALOG_RESULT_TYPE: {
      pieceSelected: "pieceSelected",
      canceled: "canceled",
    },
  }),
);

const { BoardView } = await import("./BoardView");

afterEach(() => {
  cleanup();
  instances.length = 0;
});

const FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const ANNOTATIONS: BoardAnnotation = {
  arrows: [{ from: "e2", to: "e4", color: "green" }],
  highlights: [{ square: "e4", color: "yellow" }],
};

function finishMove(
  board: InstanceType<typeof MockBoard>,
  squareFrom: string,
  squareTo: string,
) {
  const handleMoveInput = board.enableMoveInput.mock.calls[0][0];
  handleMoveInput({ type: "moveInputFinished", squareFrom, squareTo });
}

function finishPromotion(
  board: InstanceType<typeof MockBoard>,
  result: { type: string; piece?: string },
) {
  const onPromotionResult = board.showPromotionDialog.mock.calls[0][2];
  onPromotionResult(result);
}

// AC: "Given FEN + annotations mẫu, Then render đúng (snapshot)."
it("creates the board with the given FEN and wires the given annotations", () => {
  render(<BoardView fen={FEN} annotations={ANNOTATIONS} />);
  expect(instances).toHaveLength(1);
  expect(instances[0].props.position).toBe(FEN);
  expect(instances[0].addArrow).toHaveBeenCalledWith("success", "e2", "e4");
  expect(instances[0].addMarker).toHaveBeenCalledWith(expect.anything(), "e4");
});

// AC: "Given kéo tốt lên hàng 8, Then hiện chọn quân và onMoveAttempt('e7e8q')."
it("detects a pawn arriving at the last rank and shows the promotion dialog", () => {
  render(<BoardView fen={FEN} />);
  const board = instances[0];
  board.getPiece.mockReturnValue("wp");
  finishMove(board, "e7", "e8");
  expect(board.showPromotionDialog).toHaveBeenCalledWith(
    "e8",
    "w",
    expect.any(Function),
  );
});

it("reports a plain move as onMoveAttempt(uci) with no chess-rule check", () => {
  const onMoveAttempt = vi.fn();
  render(<BoardView fen={FEN} onMoveAttempt={onMoveAttempt} />);
  const board = instances[0];
  board.getPiece.mockReturnValue("wn");
  finishMove(board, "g1", "f3");
  expect(onMoveAttempt).toHaveBeenCalledWith("g1f3");
});

// Khoa #2: caller has no board reference, so BoardView must revert itself
// when onMoveAttempt doesn't result in a new fen coming back in.
it("snaps the board back to the pre-move fen when the caller rejects the move", async () => {
  const onMoveAttempt = vi.fn();
  render(<BoardView fen={FEN} onMoveAttempt={onMoveAttempt} />);
  const board = instances[0];
  board.getPiece.mockReturnValue("wn");
  finishMove(board, "g1", "f3");
  expect(onMoveAttempt).toHaveBeenCalledWith("g1f3");
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(board.setPosition).toHaveBeenCalledWith(FEN, true);
});

// Khoa #3: a canceled promotion dialog leaves the pawn visually on the last
// rank; BoardView must revert it since no onMoveAttempt is ever called.
it("snaps the board back to the pre-move fen when the promotion dialog is canceled", () => {
  render(<BoardView fen={FEN} />);
  const board = instances[0];
  board.getPiece.mockReturnValue("wp");
  finishMove(board, "e7", "e8");
  finishPromotion(board, { type: "canceled" });
  expect(board.setPosition).toHaveBeenCalledWith(FEN, true);
});

it("uses square-select instead of move input when inputMode is tap", () => {
  const onSquareTap = vi.fn();
  render(<BoardView fen={FEN} inputMode="tap" onSquareTap={onSquareTap} />);
  const board = instances[0];
  expect(board.enableMoveInput).not.toHaveBeenCalled();
  const handleSquareSelect = board.enableSquareSelect.mock.calls[0][1];
  handleSquareSelect({ square: "e4" });
  expect(onSquareTap).toHaveBeenCalledWith("e4");
});

// S1-A (Hà, QA): unmount threw "Cannot read properties of undefined
// (reading 'inputWhiteEnabled')" because the interactive/inputMode effect's
// cleanup ran after the mount-once effect's cleanup had already destroyed
// the board. MockBoard throws the same way on a destroyed instance, so this
// fails without the fix (cleanup reading boardRef.current fresh, not the
// stale closed-over board).
it("does not touch the board's input state after it has been destroyed on unmount (S1-A)", () => {
  const { unmount } = render(<BoardView fen={FEN} />);
  expect(() => unmount()).not.toThrow();
  expect(instances[0].destroy).toHaveBeenCalledTimes(1);
});

// AC: "Given mount/unmount 100 lần, Then không tăng listener/DOM node."
it("destroys exactly one board instance per mount, 100 times, with no leftover", () => {
  for (let i = 0; i < 100; i += 1) {
    const { unmount } = render(<BoardView fen={FEN} />);
    unmount();
  }
  expect(instances).toHaveLength(100);
  for (const board of instances) {
    expect(board.destroy).toHaveBeenCalledTimes(1);
  }
});
