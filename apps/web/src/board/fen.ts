import type { Square } from "./types";

function expandRank(rank: string): string[] {
  const cells: string[] = [];
  for (const char of rank) {
    if (/\d/.test(char)) {
      cells.push(...Array(Number(char)).fill(""));
    } else {
      cells.push(char);
    }
  }
  return cells;
}

function compressRank(cells: string[]): string {
  let compressed = "";
  let emptyRun = 0;
  for (const cell of cells) {
    if (cell === "") {
      emptyRun += 1;
      continue;
    }
    if (emptyRun > 0) {
      compressed += String(emptyRun);
      emptyRun = 0;
    }
    compressed += cell;
  }
  return emptyRun > 0 ? compressed + String(emptyRun) : compressed;
}

export const EMPTY_FEN = "8/8/8/8/8/8/8/8";

const FEN_PIECE_CHARS = new Set("pnbrqkPNBRQK");

// cm-chessboard's Position.setFen parses whatever it's given with no
// validation (missing ranks or bad chars just render a garbled/empty
// board), so a missing or malformed exercise.fen must be caught here
// before it reaches BoardView (ExerciseBoard falls back to EMPTY_FEN).
export function isValidFen(fen: string | undefined): fen is string {
  if (!fen) {
    return false;
  }
  const ranks = fen.split(" ")[0].split("/");
  if (ranks.length !== 8) {
    return false;
  }
  return ranks.every((rank) => {
    let squares = 0;
    for (const char of rank) {
      if (/[1-8]/.test(char)) {
        squares += Number(char);
      } else if (FEN_PIECE_CHARS.has(char)) {
        squares += 1;
      } else {
        return false;
      }
    }
    return squares === 8;
  });
}

// Places a single piece on a square of the given FEN for display only — a
// placePiece exercise (first-playable.md, onSquareTap) has no real
// board/engine move behind it (see piece-placement.ts in
// @chesspath/lesson-engine, "no need for chess-core here"), so BoardView's
// fen prop is updated directly to show the piece the learner just tapped.
export function placePieceOnFen(
  fen: string,
  square: Square,
  piece: string,
): string {
  const [placement, ...rest] = fen.split(" ");
  const ranks = placement.split("/");
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rankIndex = 8 - Number(square[1]);
  const cells = expandRank(ranks[rankIndex]);
  cells[file] = piece;
  ranks[rankIndex] = compressRank(cells);
  return [ranks.join("/"), ...rest].join(" ");
}
