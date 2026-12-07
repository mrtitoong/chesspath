import { describe, expect, it } from "vitest";
import { contentSchemaPlaceholder } from "./index";

describe("@chesspath/content-schema placeholder", () => {
  it("exports a truthy placeholder until real logic lands", () => {
    expect(contentSchemaPlaceholder).toBe(true);
  });
});
