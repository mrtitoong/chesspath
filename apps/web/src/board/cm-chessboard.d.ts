// cm-chessboard 8.15.8 ships no .d.ts (only src/ + assets/, see its package.json
// "files"). Minimal ambient types for just the API BoardView.tsx uses.

declare module "cm-chessboard/src/Chessboard.js" {
  export const COLOR: { white: "w"; black: "b" };
  export const INPUT_EVENT_TYPE: {
    moveInputStarted: "moveInputStarted";
    movingOverSquare: "movingOverSquare";
    validateMoveInput: "validateMoveInput";
    moveInputCanceled: "moveInputCanceled";
    moveInputFinished: "moveInputFinished";
  };
  export const POINTER_EVENTS: { pointerdown: "pointerdown" } & Record<
    string,
    string
  >;

  export interface ChessboardMoveInputEvent {
    type: string;
    squareFrom?: string;
    squareTo?: string | null;
    piece?: string | null;
  }
  export interface ChessboardSquareSelectEvent {
    eventType: string;
    square: string | null;
  }
  export interface ChessboardExtensionConfig {
    class: new (
      chessboard: Chessboard,
      props?: Record<string, unknown>,
    ) => unknown;
    props?: Record<string, unknown>;
  }
  export interface ChessboardProps {
    position?: string;
    orientation?: "w" | "b";
    responsive?: boolean;
    assetsUrl?: string;
    extensions?: ChessboardExtensionConfig[];
    [key: string]: unknown;
  }

  export class Chessboard {
    constructor(context: HTMLElement | null, props?: ChessboardProps);
    setPosition(fen: string, animated?: boolean): Promise<void>;
    setOrientation(color: "w" | "b", animated?: boolean): Promise<void>;
    getOrientation(): "w" | "b";
    getPiece(square: string): string | undefined;
    enableMoveInput(
      eventHandler: (event: ChessboardMoveInputEvent) => boolean | void,
      color?: "w" | "b",
    ): void;
    disableMoveInput(): void;
    isMoveInputEnabled(): boolean;
    enableSquareSelect(
      eventType: string,
      eventHandler: (event: ChessboardSquareSelectEvent) => void,
    ): void;
    disableSquareSelect(eventType: string): void;
    isSquareSelectEnabled(): boolean;
    showPromotionDialog(
      square: string,
      color: string,
      callback: (result: {
        type: string;
        square?: string;
        piece?: string;
      }) => void,
    ): void;
    addArrow(type: unknown, from: string, to: string): void;
    removeArrows(): void;
    addMarker(type: unknown, square: string): void;
    removeMarkers(): void;
    destroy(): void;
  }
}

declare module "cm-chessboard/src/extensions/arrows/Arrows.js" {
  import type { Chessboard } from "cm-chessboard/src/Chessboard.js";
  export const ARROW_TYPE: {
    success: unknown;
    secondary: unknown;
    warning: unknown;
    info: unknown;
    danger: unknown;
  };
  export class Arrows {
    constructor(chessboard: Chessboard, props?: Record<string, unknown>);
  }
}

declare module "cm-chessboard/src/extensions/markers/Markers.js" {
  import type { Chessboard } from "cm-chessboard/src/Chessboard.js";
  export class Markers {
    constructor(chessboard: Chessboard, props?: Record<string, unknown>);
  }
}

declare module "cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js" {
  import type { Chessboard } from "cm-chessboard/src/Chessboard.js";
  export const PROMOTION_DIALOG_RESULT_TYPE: {
    pieceSelected: "pieceSelected";
    canceled: "canceled";
  };
  export class PromotionDialog {
    constructor(chessboard: Chessboard, props?: Record<string, unknown>);
  }
}
