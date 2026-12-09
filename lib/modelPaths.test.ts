import { expect, test } from "vitest";
import { BURGER_MODEL_PATH, modelPath } from "./modelPaths";

test("simplified models load from the low-poly folder", () => {
  expect(modelPath("onion_rings_extra")).toBe("/3d-models-lowpoly/onion_rings_extra.glb");
  expect(BURGER_MODEL_PATH).toBe("/3d-models-lowpoly/burger.glb");
});

test("other models load the original", () => {
  expect(modelPath("french_fries")).toBe("/3d-models/french_fries.glb");
});
