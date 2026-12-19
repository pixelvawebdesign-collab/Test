"use client";

import { Suspense } from "react";
import type { ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls, Stage, useGLTF } from "@react-three/drei";
import { SceneBoundary } from "./SceneBoundary";
import { SceneProvider, useScenePreset } from "./SceneProvider";

function ProductModel({ modelUrl }: { modelUrl: string }) {
  const { scene } = useGLTF(modelUrl);
  return <primitive object={scene} dispose={null} />;
}

function ViewerCanvas({ modelUrl, autoRotate }: { modelUrl: string; autoRotate: boolean }) {
  const preset = useScenePreset();

  return (
    <Canvas
      camera={{ position: preset.camera.position, fov: preset.camera.fov }}
      dpr={preset.dpr}
      frameloop={autoRotate ? "always" : "demand"}
      shadows
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, background: "transparent" }}
    >
      <color attach="background" args={["#F5F7FB"]} />
      <Suspense
        fallback={
          <Html center>
            <span style={{ color: "#4B5563", fontSize: "12px", whiteSpace: "nowrap" }}>
              در حال بارگذاری مدل…
            </span>
          </Html>
        }
      >
        <Stage environment="studio" intensity={0.7} shadows="contact">
          <ProductModel modelUrl={modelUrl} />
        </Stage>
      </Suspense>
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        autoRotate={autoRotate}
        autoRotateSpeed={0.65}
        minPolarAngle={Math.PI / 3.4}
        maxPolarAngle={Math.PI / 1.75}
        minDistance={2.2}
        maxDistance={8}
      />
    </Canvas>
  );
}

export default function ProductViewerCanvas({
  modelUrl,
  fallback,
  autoRotate = false,
}: {
  modelUrl: string;
  fallback: ReactNode;
  autoRotate?: boolean;
}) {
  return (
    <SceneBoundary fallback={fallback}>
      <SceneProvider name="product">
        <ViewerCanvas modelUrl={modelUrl} autoRotate={autoRotate} />
      </SceneProvider>
    </SceneBoundary>
  );
}
