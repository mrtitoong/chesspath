import { describe, expect, it } from "vitest";
import { tournamentPlaceholder } from "./index";

describe("@chesspath/tournament placeholder", () => {
  it("exports a truthy placeholder until real logic lands", () => {
    expect(tournamentPlaceholder).toBe(true);
  });
});
