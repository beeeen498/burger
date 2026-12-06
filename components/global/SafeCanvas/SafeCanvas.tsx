"use client";

// ----- A 3D canvas that can't take the page down (review item #2) -----
// If a model fails to load (or the phone can't do WebGL), only this box shows the 🍔
// fallback; the rest of the page keeps working.

import { Canvas, type CanvasProps } from "@react-three/fiber";
import BurgerErrorBoundary from "./BurgerErrorBoundary";

export default function SafeCanvas(props: CanvasProps) {
  return (
    <BurgerErrorBoundary>
      <Canvas {...props} />
    </BurgerErrorBoundary>
  );
}
