import { useEffect, useRef } from "react";
import {
  Chessboard,
  COLOR,
  INPUT_EVENT_TYPE,
  POINTER_EVENTS,
} from "cm-chessboard/src/Chessboard.js";
import {
  Arrows,
  ARROW_TYPE,
} from "cm-chessboard/src/extensions/arrows/Arrows.js";
import { Markers } from "cm-chessboard/src/extensions/markers/Markers.js";
import {
  PromotionDialog,
  PROMOTION_DIALOG_RESULT_TYPE,
} from "cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js";
import "cm-chessboard/assets/chessboard.css";
import "cm-chessboard/assets/extensions/arrows/arrows.css";
import "cm-chessboard/assets/extensions/markers/markers.css";
import "cm-chessboard/assets/extensions/promotion-dialog/promotion-dialog.css";
import type { AnnotationColor, BoardViewProps, Square } from "./types";

const ARROW_TYPE_BY_COLOR: Record<AnnotationColor, unknown> = {
  green: ARROW_TYPE.success,
  red: ARROW_TYPE.danger,
  blue: ARROW_TYPE.info,
  yellow: ARROW_TYPE.warning,
};

// cm-chessboard's exported MARKER_TYPE only covers the "danger" filled circle;
// the other filled-circle classes exist in markers.css but aren't exported as
// constants, so they're named here directly with the same sprite slice as
// the exported circleDangerFilled.
const filledCircle = (cssClass: string) => ({
  class: cssClass,
  slice: "markerCircleFilled",
});
const HIGHLIGHT_MARKER_TYPE_BY_COLOR: Record<
  AnnotationColor,
  { class: string; slice: string }
> = {
  green: filledCircle("marker-circle-success-filled"),
  red: filledCircle("marker-circle-danger-filled"),
  blue: filledCircle("marker-circle-info-filled"),
  yellow: filledCircle("marker-circle-warning-filled"),
};

function colorOf(orientation: "w" | "b" | undefined) {
  return orientation === "b" ? COLOR.black : COLOR.white;
}

function toUci(squareFrom: string, squareTo: string, promotionPiece?: string) {
  return promotionPiece
    ? `${squareFrom}${squareTo}${promotionPiece}`
    : `${squareFrom}${squareTo}`;
}

// enableMoveInput/enableSquareSelect each throw if called while already
// enabled, so both input modes must be torn down before switching between
// them or re-enabling (effect re-run, unmount).
function disableAllInput(board: InstanceType<typeof Chessboard>) {
  if (board.isMoveInputEnabled()) {
    board.disableMoveInput();
  }
  if (board.isSquareSelectEnabled()) {
    board.disableSquareSelect(POINTER_EVENTS.pointerdown);
  }
}

export function BoardView({
  fen,
  orientation,
  annotations,
  interactive = true,
  inputMode = "drag",
  onSquareTap,
  onMoveAttempt,
}: BoardViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<InstanceType<typeof Chessboard> | null>(null);
  const isFirstFenRender = useRef(true);
  const isFirstOrientationRender = useRef(true);
  const onSquareTapRef = useRef(onSquareTap);
  const onMoveAttemptRef = useRef(onMoveAttempt);
  // Tracks the fen BoardView is controlled by (the fen prop), read fresh
  // inside async/deferred callbacks below to tell "caller accepted the move
  // and passed a new fen" apart from "caller rejected it, fen is unchanged".
  const fenRef = useRef(fen);
  onSquareTapRef.current = onSquareTap;
  onMoveAttemptRef.current = onMoveAttempt;
  fenRef.current = fen;

  // Mount once: cm-chessboard owns the DOM inside the container directly, so
  // React must never re-render into it; all later prop changes go through its
  // own imperative API in the effects below.
  useEffect(() => {
    const board = new Chessboard(containerRef.current, {
      position: fen,
      orientation: colorOf(orientation),
      responsive: true,
      assetsUrl: "/cm-chessboard/",
      extensions: [
        { class: Markers },
        { class: Arrows },
        { class: PromotionDialog },
      ],
    });
    boardRef.current = board;
    return () => {
      board.destroy();
      boardRef.current = null;
    };
    // Intentionally mount-once: fen/orientation at creation time only, later
    // changes are applied imperatively by the effects below.
  }, []);

  useEffect(() => {
    if (isFirstFenRender.current) {
      isFirstFenRender.current = false;
      return;
    }
    void boardRef.current?.setPosition(fen, true);
  }, [fen]);

  useEffect(() => {
    if (isFirstOrientationRender.current) {
      isFirstOrientationRender.current = false;
      return;
    }
    void boardRef.current?.setOrientation(colorOf(orientation), true);
  }, [orientation]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) {
      return;
    }
    board.removeArrows();
    board.removeMarkers();
    for (const arrow of annotations?.arrows ?? []) {
      board.addArrow(
        ARROW_TYPE_BY_COLOR[arrow.color ?? "green"],
        arrow.from,
        arrow.to,
      );
    }
    for (const highlight of annotations?.highlights ?? []) {
      board.addMarker(
        HIGHLIGHT_MARKER_TYPE_BY_COLOR[highlight.color ?? "green"],
        highlight.square,
      );
    }
  }, [annotations]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) {
      return;
    }

    const handleSquareSelect = (event: { square: string | null }) => {
      if (event.square) {
        onSquareTapRef.current?.(event.square as Square);
      }
    };

    // No chess-rule logic here (BoardView must stay rule-free): any move is
    // visually allowed to complete; legality is judged by the caller via
    // onMoveAttempt. The caller has no board reference, so BoardView itself
    // is controlled by the fen prop: if a move/promotion attempt doesn't
    // result in a new fen coming back in, snapPositionIfRejected below puts
    // the board back to the fen it was controlled by before the attempt.
    const snapPositionIfRejected = (fenBeforeAttempt: string) => {
      setTimeout(() => {
        if (fenRef.current === fenBeforeAttempt && boardRef.current) {
          void boardRef.current.setPosition(fenBeforeAttempt, true);
        }
      }, 0);
    };

    const handleMoveInput = (event: {
      type: string;
      squareFrom?: string;
      squareTo?: string | null;
    }) => {
      switch (event.type) {
        case INPUT_EVENT_TYPE.moveInputStarted:
        case INPUT_EVENT_TYPE.validateMoveInput:
          return true;
        case INPUT_EVENT_TYPE.moveInputFinished: {
          const { squareFrom, squareTo } = event;
          if (!squareFrom || !squareTo) {
            return;
          }
          const piece = board.getPiece(squareTo);
          const isPawn = piece?.[1] === "p";
          const lastRank = squareTo[1] === "8" || squareTo[1] === "1";
          if (isPawn && lastRank) {
            const movedColor = piece[0];
            const fenBeforeAttempt = fenRef.current;
            board.showPromotionDialog(
              squareTo,
              movedColor,
              (result: { type: string; piece?: string }) => {
                if (
                  result.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected &&
                  result.piece
                ) {
                  onMoveAttemptRef.current?.(
                    toUci(squareFrom, squareTo, result.piece[1]),
                  );
                  snapPositionIfRejected(fenBeforeAttempt);
                } else if (
                  result.type === PROMOTION_DIALOG_RESULT_TYPE.canceled
                ) {
                  void board.setPosition(fenBeforeAttempt, true);
                }
              },
            );
            return;
          }
          const fenBeforeAttempt = fenRef.current;
          onMoveAttemptRef.current?.(toUci(squareFrom, squareTo));
          snapPositionIfRejected(fenBeforeAttempt);
          return;
        }
        default:
          return;
      }
    };

    disableAllInput(board);
    if (interactive) {
      if (inputMode === "tap") {
        board.enableSquareSelect(
          POINTER_EVENTS.pointerdown,
          handleSquareSelect,
        );
      } else {
        board.enableMoveInput(handleMoveInput);
      }
    }
    // Reads boardRef.current fresh rather than closing over `board`: on
    // unmount, React runs effect cleanups in declaration order, so the
    // mount-once effect's cleanup (board.destroy(); boardRef.current = null)
    // above always runs before this one. Closing over `board` would call
    // disableAllInput on an already-destroyed instance (S1-A: "Cannot read
    // properties of undefined (reading 'inputWhiteEnabled')").
    return () => {
      if (boardRef.current) {
        disableAllInput(boardRef.current);
      }
    };
  }, [interactive, inputMode]);

  return (
    <div ref={containerRef} className="boardview" data-testid="boardview" />
  );
}
