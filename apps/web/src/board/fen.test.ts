import { expect, it } from "vitest";
import { isValidFen, placePieceOnFen } from "./fen";

it("isValidFen accepts a real 8-rank fen and rejects missing/malformed ones", () => {
  expect(isValidFen("4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1")).toBe(true);
  expect(isValidFen(undefined)).toBe(false);
  expect(isValidFen("")).toBe(false);
  expect(isValidFen("8/8/8/8/8/8/8")).toBe(false); // only 7 ranks
  expect(isValidFen("8/8/8/8/8/8/8/zz")).toBe(false); // bad char
  expect(isValidFen("8/8/8/8/8/8/8/9")).toBe(false); // rank sums to 9
});

// Fixture: l0-setup-02-ex1's fen + placePiece "K" on its correct square
// "e1" must equal l0-setup-02-ex2's fen exactly (real authored content,
// data/content/level-0/exercises) — ex2 is literally "the board after
// ex1's King has been placed".
it("placing White's King on e1 matches the real ex1 -> ex2 content fixture", () => {
  const before = "4k3/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1";
  const after = "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1";
  expect(placePieceOnFen(before, "e1", "K")).toBe(after);
});

it("places a piece into an empty rank without disturbing other empty squares", () => {
  expect(placePieceOnFen("8/8/8/8/8/8/8/8 w - - 0 1", "a1", "K")).toBe(
    "8/8/8/8/8/8/8/K7 w - - 0 1",
  );
  expect(placePieceOnFen("8/8/8/8/8/8/8/8 w - - 0 1", "h8", "q")).toBe(
    "7q/8/8/8/8/8/8/8 w - - 0 1",
  );
});

it("places a piece between two existing pieces on the same rank", () => {
  expect(placePieceOnFen("4k3/8/8/8/8/8/8/8 w - - 0 1", "a8", "r")).toBe(
    "r3k3/8/8/8/8/8/8/8 w - - 0 1",
  );
});
