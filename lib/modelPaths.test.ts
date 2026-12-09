import { expect, test } from "vitest";
import { BURGER_MODEL_PATH, modelPath, resolveModelPath } from "./modelPaths";

test("simplified models load from the low-poly folder", () => {
  expect(modelPath("onion_rings_extra")).toBe("/3d-models-lowpoly/onion_rings_extra.glb");
  expect(BURGER_MODEL_PATH).toBe("/3d-models-lowpoly/burger.glb");
});

test("other models load the original", () => {
  expect(modelPath("french_fries")).toBe("/3d-models/french_fries.glb");
});

test("database paths of simplified models go to the low-poly copy", () => {
  expect(resolveModelPath("/3d-models/waffles.glb")).toBe("/3d-models-lowpoly/waffles.glb");
  expect(resolveModelPath("/3d-models/nuggets_extra.glb")).toBe("/3d-models-lowpoly/nuggets_extra.glb");
});

test("other database paths stay as they are", () => {
  expect(resolveModelPath("/3d-models/ketchup.glb")).toBe("/3d-models/ketchup.glb");
  expect(resolveModelPath("https://example.com/model.glb")).toBe("https://example.com/model.glb");
});
