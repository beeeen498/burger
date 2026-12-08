// Where each 3D model is loaded from.
// The simplified (low-poly) copies live in /3d-models-lowpoly; the originals in
// /3d-models are never changed. To go back to an original, remove its name
// from LOWPOLY_MODELS.

const LOWPOLY_MODELS = new Set(["burger", "onion_rings_extra", "nuggets_extra"]);

export function modelPath(name: string): string {
  const folder = LOWPOLY_MODELS.has(name) ? "3d-models-lowpoly" : "3d-models";
  return `/${folder}/${name}.glb`;
}

export const BURGER_MODEL_PATH = modelPath("burger");
