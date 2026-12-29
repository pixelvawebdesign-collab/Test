"use client";

import { Canvas } from "@react-three/fiber";
import { SceneBoundary } from "./SceneBoundary";
import { NovaOrbitFallback } from "./nova-orbit/NovaOrbitFallback";
import { NovaOrbitScene } from "./nova-orbit/NovaOrbitScene";
import {
  useNovaOrbitPageVisibility,
  useNovaOrbitProfile,
} from "./nova-orbit/use-nova-orbit-profile";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

export default function HeroScene() {
  const profile = useNovaOrbitProfile();
  const reducedMotion = usePrefersReducedMotion();
  const pageVisible = useNovaOrbitPageVisibility();

  if (!profile.render3D) {
    return <NovaOrbitFallback />;
  }

  const frameloop =
    !pageVisible
      ? "never"
      : profile.ambientMotion && !reducedMotion
        ? "always"
        : "demand";

  return (
    <SceneBoundary fallback={<NovaOrbitFallback />}>
      <Canvas
        camera={{
          position: profile.cameraPosition,
          fov: profile.fov,
        }}
        dpr={profile.dpr}
        shadows={profile.shadows}
        frameloop={frameloop}
        gl={{
          alpha: true,
          antialias: profile.antialias,
          powerPreference: "high-performance",
          stencil: false,
        }}
        style={{
          position: "absolute",
          inset: 0,
          background: "transparent",
        }}
      >
        <NovaOrbitScene profile={profile} reducedMotion={reducedMotion} />
      </Canvas>
    </SceneBoundary>
  );
}
