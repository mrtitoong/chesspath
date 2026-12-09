import { describe, expect, it } from "vitest";
import { protocolPlaceholder } from "./index";

describe("@chesspath/protocol placeholder", () => {
  it("exports a truthy placeholder until real logic lands", () => {
    expect(protocolPlaceholder).toBe(true);
  });
});
