import { describe, expect, it } from "vitest";
import { placeholder } from "./index";

describe("@chesspath/api placeholder", () => {
  it("returns the app name until real logic lands", () => {
    expect(placeholder()).toBe("api");
  });
});
