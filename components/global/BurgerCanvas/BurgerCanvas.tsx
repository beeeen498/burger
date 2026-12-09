"use client";

import { useThree, useFrame } from "@react-three/fiber";
import SafeCanvas from "@/components/global/SafeCanvas/SafeCanvas";
import * as THREE from "three";
import { useEffect, useRef, useMemo, useState } from "react";
import { useGLTF } from "@react-three/drei";
import {
  stackBurgerLayers,
  buildBurgerSequence,
  BurgerIngredients,
} from "@/lib/burgerUtils";
import { BURGER_MODEL_PATH, modelPath } from "@/lib/modelPaths";
import styles from "./BurgerCanvas.module.scss";

// Props accepted by both the outer and inner components
interface BurgerCanvasProps {
  ingredients: BurgerIngredients;
  sideItems?: string[];
  cameraOffset?: number;
  scale?: number;
  spin?: boolean;
}

// ── Props for BurgerScene — extends BurgerCanvasProps with onReady callback ──
interface BurgerSceneProps extends BurgerCanvasProps {
  onReady: () => void;
}

// Props for SideItem
interface SideItemProps {
  model: string;
  position: [number, number, number];
  scale: number;
  showShadow: boolean;
}

// Inner component — loads and renders a single side item (fries, milkshake etc)
// Must live inside <Canvas> to access the Three.js context
function SideItem({ model, position, scale, showShadow }: SideItemProps) {
  const { scene } = useGLTF(model);
  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    return clone;
  }, [scene]);

  const shadowTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(0,0,0,0.7)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, [model]);

  return (
    <group position={position}>
      <primitive object={clonedScene} scale={scale} />
      {showShadow && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[-8.3, -2.7, 0]}
          scale={[5, 5, 2]}
        >
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial
            map={shadowTexture}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

// positioning the side items
const SIDE_ITEM_CONFIG: {
  [key: string]: {
    position: [number, number, number];
    scale: number;
    showShadow: boolean;
  };
} = {
  french_fries: { position: [-2, 6, -10], scale: 0.1, showShadow: true },
  vanilla_milkshake: { position: [9, 6, -10], scale: 0.13, showShadow: false },
  chocolate_milkshake: {
    position: [9, 6, -10],
    scale: 0.13,
    showShadow: false,
  },
  strawberry_milkshake: {
    position: [9, 6, -10],
    scale: 0.13,
    showShadow: false,
  },
  onion_rings_extra: { position: [-2, 6, -10], scale: 0.1, showShadow: true },
  nuggets_extra: { position: [-2, 6, -10], scale: 0.1, showShadow: true },
};

// Inner component — must live inside <Canvas> to access the Three.js context.
// Responsible for loading the GLB, extracting meshes, and stacking the burger layers.
function BurgerScene({
  ingredients,
  cameraOffset = 14.5,
  scale = 0.13,
  spin = false,
  onReady,
}: BurgerSceneProps) {
  // Ref to the Three.js group that holds the stacked burger layers
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  // Ref to store extracted meshes by name — e.g. meshes.current["patty"]
  // useRef is used instead of useState because we don't need a re-render when meshes populate
  const meshes = useRef<{ [key: string]: THREE.Mesh }>({});

  // Load the shared GLB model that contains all ingredient meshes
  const { scene } = useGLTF(BURGER_MODEL_PATH);
  // The camera is read inside effects through get(): changing a value a hook returned breaks React's rules
  const getThree = useThree((state) => state.get);

  useEffect(() => {
    // Walk through every object in the GLB scene and extract the meshes by name
    scene.traverse((obj: THREE.Object3D) => {
      if ((obj as THREE.Mesh).isMesh) {
        // bacon is exported as multiple strips (bacon_1, bacon_2 etc)
        // store each strip individually and also map bacon_1 as "bacon"
        // for stackBurgerLayers to use as the reference mesh
        if (obj.name.startsWith("bacon_")) {
          meshes.current[obj.name] = obj as THREE.Mesh;
          if (obj.name === "bacon_1") {
            meshes.current["bacon"] = obj as THREE.Mesh;
          }
          // nuggets are exported as multiple pieces (nuggets_1, nuggets_2 etc)
          // same pattern as bacon — store individually and map nuggets_1 as "nuggets"
        } else if (obj.name.startsWith("nuggets_")) {
          meshes.current[obj.name] = obj as THREE.Mesh;
          if (obj.name === "nuggets_1") {
            meshes.current["nuggets"] = obj as THREE.Mesh;
          }
          // shrimps are exported as multiple pieces (shrimps_1, shrimps_2 etc)
          // same pattern as bacon/nuggets — store individually and map shrimps_1 as "shrimps"
        } else if (obj.name.startsWith("shrimps_")) {
          meshes.current[obj.name] = obj as THREE.Mesh;
          if (obj.name === "shrimps_1") {
            meshes.current["shrimps"] = obj as THREE.Mesh;
          }

          // all other meshes are single objects — store directly by name
        } else {
          meshes.current[obj.name] = obj as THREE.Mesh;
        }
      }
    });

    // Stack the layers and get the total bounding box of the assembled burger
    if (!groupRef.current) return;
    const { totalBox } = stackBurgerLayers(
      groupRef.current,
      meshes.current,
      buildBurgerSequence(ingredients),
    );

    // ── Re-center the burger for clean spinning ──
    if (spinRef.current) {
      const box = new THREE.Box3().setFromObject(spinRef.current);
      const center = box.getCenter(new THREE.Vector3());
      groupRef.current.position.x -= center.x;
      groupRef.current.position.z -= center.z;
    }

    // Point the camera at the bottom third of the burger stack
    const stackBottom = totalBox.min.y;
    const stackTop = totalBox.max.y;

    // moving burgers on y axis
    const camera = getThree().camera;
    camera.position.set(0, stackBottom + cameraOffset, 120);
    (camera as THREE.PerspectiveCamera).fov = 15;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();

    // ── Position shadow disc under the burger ──
    if (shadowRef.current) {
      shadowRef.current.position.set(0, totalBox.min.y - 0.5, 0);
    }

    // ── Signal that the scene is ready ──
    onReady();
  }, [scene, ingredients, getThree]);

  // ── Slow spin when enabled ──
  useFrame(() => {
    if (spin && spinRef.current) {
      spinRef.current.rotation.y += 0.008;
    }
  });

  return (
    <group ref={spinRef}>
      <group ref={groupRef} scale={scale} rotation={[0.1, 0, 0]} />
      {/* Shadow disc under burger */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} scale={[7, 7, 10]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial transparent depthWrite={false}>
          <canvasTexture
            attach="map"
            image={(() => {
              const canvas = document.createElement("canvas");
              canvas.width = 128;
              canvas.height = 128;
              const ctx = canvas.getContext("2d")!;
              const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
              gradient.addColorStop(0, "rgba(0,0,0,0.7)");
              gradient.addColorStop(1, "rgba(0,0,0,0)");
              ctx.fillStyle = gradient;
              ctx.fillRect(0, 0, 128, 128);
              return canvas;
            })()}
          />
        </meshBasicMaterial>
      </mesh>
    </group>
  );
}

// Outer component — renders the Canvas wrapper and scene lighting.
// BurgerScene is mounted inside so it has access to the Three.js context.
// Accepts an ingredients prop — a BurgerIngredients object describing
// which ingredients to include. The fixed stacking order is enforced
// internally by buildBurgerSequence in burgerUtils.
export default function BurgerCanvas({
  ingredients,
  sideItems,
  cameraOffset,
  scale,
  spin,
}: BurgerCanvasProps) {
  const [ready, setReady] = useState(false);

  return (
    <div className={styles.canvasWrapper} style={{ opacity: ready ? 1 : 0 }}>
      <SafeCanvas
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <ambientLight intensity={1.2} />
        <directionalLight position={[5, 5, 5]} intensity={2} />
        <BurgerScene
          ingredients={ingredients}
          cameraOffset={cameraOffset}
          scale={scale}
          spin={spin}
          onReady={() => setReady(true)}
        />
        {sideItems?.map((item) => {
          const config = SIDE_ITEM_CONFIG[item];
          if (!config) return null;
          return (
            <SideItem
              key={item}
              model={modelPath(item)}
              position={config.position}
              scale={config.scale}
              showShadow={config.showShadow}
            />
          );
        })}
      </SafeCanvas>
    </div>
  );
}

// Preload the GLB so it's ready before the component mounts
useGLTF.preload(BURGER_MODEL_PATH);
useGLTF.preload(modelPath("french_fries"));
useGLTF.preload(modelPath("onion_rings_extra"));
useGLTF.preload(modelPath("nuggets_extra"));
useGLTF.preload(modelPath("vanilla_milkshake"));
useGLTF.preload(modelPath("strawberry_milkshake"));
useGLTF.preload(modelPath("chocolate_milkshake"));
