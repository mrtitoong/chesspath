// Mirrors the BoardAnnotation/Color/Square shapes in data/schemas/common.schema.json.
// packages/content-schema has no generated types yet (still a placeholder), so these
// are hand-written to match the JSON schema until that package generates them.

export type File = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h";
export type Rank = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8";
export type Square = `${File}${Rank}`;

export type AnnotationColor = "green" | "red" | "blue" | "yellow";

export interface BoardArrow {
  from: Square;
  to: Square;
  color?: AnnotationColor;
}

export interface BoardHighlight {
  square: Square;
  color?: AnnotationColor;
}

export interface BoardAnnotation {
  arrows?: BoardArrow[];
  highlights?: BoardHighlight[];
}

export type BoardOrientation = "w" | "b";
export type BoardInputMode = "tap" | "drag";

export interface BoardViewProps {
  fen: string;
  orientation?: BoardOrientation;
  annotations?: BoardAnnotation;
  interactive?: boolean;
  /** "tap" is the mobile default, "drag" otherwise (TDD backlog C2). */
  inputMode?: BoardInputMode;
  onSquareTap?: (square: Square) => void;
  /** uci: "e2e4" or "e7e8q" for a promotion. */
  onMoveAttempt?: (uci: string) => void;
}
