// Where each 3D model is loaded from.
// The simplified (low-poly) copies live in /3d-models-lowpoly; the originals in
// /3d-models are never changed. To go back to an original, remove its name
// from LOWPOLY_MODELS (and from .vercelignore, which keeps unused originals off Vercel).

const LOWPOLY_MODELS = new Set(["burger", "onion_rings_extra", "nuggets_extra", "waffles"]);

export function modelPath(name: string): string {
  const folder = LOWPOLY_MODELS.has(name) ? "3d-models-lowpoly" : "3d-models";
  return `/${folder}/${name}.glb`;
}

export const BURGER_MODEL_PATH = modelPath("burger");

// Menu items in the database store a full path ("/3d-models/waffles.glb").
// Send it through the same choice, so the menu cards get the low-poly copy too.
export function resolveModelPath(path: string): string {
  const match = path.match(/^\/3d-models\/([a-z0-9_]+)\.glb$/);
  return match ? modelPath(match[1]) : path;
}
