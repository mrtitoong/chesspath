// @vitest-environment jsdom
//
// jsdom has no working SVG transform API (`SVGElement.createSVGTransform` is
// missing), so cm-chessboard's real renderer throws if mounted here. Actual
// rendered pixels / taps / drags are covered by the Playwright suite instead
// (see backlog C2: "Playwright cho chạm/kéo"). These tests mock the library
// and verify BoardView's own prop-wiring and cleanup contract.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BoardAnnotation } from "./types";

const { instances, MockBoard } = vi.hoisted(() => {
  class MockBoard {
    props: Record<string, unknown>;
    destroy = vi.fn();
    setPosition = vi.fn();
    setOrientation = vi.fn();
    getPiece = vi.fn();
    enableMoveInput = vi.fn();
    disableMoveInput = vi.fn();
    isMoveInputEnabled = vi.fn(() => false);
    enableSquareSelect = vi.fn();
    disableSquareSelect = vi.fn();
    isSquareSelectEnabled = vi.fn(() => false);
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
  const handleMoveInput = board.enableMoveInput.mock.calls[0][0];
  handleMoveInput({
    type: "moveInputFinished",
    squareFrom: "e7",
    squareTo: "e8",
  });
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
  const handleMoveInput = board.enableMoveInput.mock.calls[0][0];
  handleMoveInput({
    type: "moveInputFinished",
    squareFrom: "g1",
    squareTo: "f3",
  });
  expect(onMoveAttempt).toHaveBeenCalledWith("g1f3");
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

// AC: "Given mount/unmount 100 lần, Then không tăng listener/DOM node."
describe("BoardView mount/unmount", () => {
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
});
