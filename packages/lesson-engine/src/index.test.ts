import { describe, expect, it } from "vitest";
import { lessonEnginePlaceholder } from "./index";

describe("@chesspath/lesson-engine placeholder", () => {
  it("exports a truthy placeholder until real logic lands", () => {
    expect(lessonEnginePlaceholder).toBe(true);
  });
});
