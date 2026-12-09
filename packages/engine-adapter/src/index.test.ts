import { describe, expect, it } from "vitest";
import { engineAdapterPlaceholder } from "./index";

describe("@chesspath/engine-adapter placeholder", () => {
  it("exports a truthy placeholder until real logic lands", () => {
    expect(engineAdapterPlaceholder).toBe(true);
  });
});
