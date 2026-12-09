import { describe, expect, it } from "vitest";
import { chessCorePlaceholder } from "./index";

describe("@chesspath/chess-core placeholder", () => {
  it("exports a truthy placeholder until real logic lands", () => {
    expect(chessCorePlaceholder).toBe(true);
  });
});
