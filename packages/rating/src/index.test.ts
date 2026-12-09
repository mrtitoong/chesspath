import { describe, expect, it } from "vitest";
import { ratingPlaceholder } from "./index";

describe("@chesspath/rating placeholder", () => {
  it("exports a truthy placeholder until real logic lands", () => {
    expect(ratingPlaceholder).toBe(true);
  });
});
