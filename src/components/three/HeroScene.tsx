"use client";

import { useRef } from "react";
import type { Group } from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { SceneBoundary } from "./SceneBoundary";
import { SceneProvider, useScenePreset } from "./SceneProvider";
import { StudioLighting } from "./primitives/StudioLighting";
import { ReflectiveFloor } from "./primitives/ReflectiveFloor";
import { useNovaTokens } from "@/hooks/use-nova-tokens";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

function HeroObjects({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null);

  useFrame(({ pointer, clock }) => {
    if (!group.current || reducedMotion) return;
    group.current.rotation.y += (pointer.x * 0.22 - group.current.rotation.y) * 0.035;
    group.current.rotation.x += (-pointer.y * 0.12 - group.current.rotation.x) * 0.035;
    group.current.position.y = Math.sin(clock.elapsedTime * 0.55) * 0.045;
  });

  return (
    <group ref={group}>
      <Float
        speed={reducedMotion ? 0 : 0.8}
        rotationIntensity={reducedMotion ? 0 : 0.22}
        floatIntensity={reducedMotion ? 0 : 0.24}
      >
        <mesh position={[0, 0.02, 0.15]} castShadow>
          <boxGeometry args={[0.78, 1.48, 0.12]} />
          <meshPhysicalMaterial
            color="#1B2837"
            metalness={0.82}
            roughness={0.2}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        </mesh>
        <mesh position={[0, 0.02, 0.22]}>
          <boxGeometry args={[0.68, 1.36, 0.012]} />
          <meshPhysicalMaterial
            color="#182A3A"
            metalness={0.42}
            roughness={0.16}
            emissive="#102B45"
            emissiveIntensity={0.36}
          />
        </mesh>
      </Float>

      <Float
        speed={reducedMotion ? 0 : 0.65}
        rotationIntensity={reducedMotion ? 0 : 0.38}
        floatIntensity={reducedMotion ? 0 : 0.38}
      >
        <mesh position={[1.55, -0.22, -0.45]} castShadow>
          <torusKnotGeometry args={[0.34, 0.09, 140, 20]} />
          <meshPhysicalMaterial
            color="#2563EB"
            metalness={0.92}
            roughness={0.14}
            clearcoat={1}
          />
        </mesh>
      </Float>

      <Float
        speed={reducedMotion ? 0 : 0.85}
        rotationIntensity={reducedMotion ? 0 : 0.2}
        floatIntensity={reducedMotion ? 0 : 0.28}
      >
        <mesh position={[-1.45, 0.55, -0.5]} castShadow>
          <icosahedronGeometry args={[0.42, 1]} />
          <meshPhysicalMaterial
            color="#A8E8D8"
            metalness={0.62}
            roughness={0.24}
            clearcoat={0.85}
          />
        </mesh>
      </Float>
    </group>
  );
}

function HeroCanvas() {
  const preset = useScenePreset();
  const tokens = useNovaTokens();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <Canvas
      camera={{ position: preset.camera.position, fov: preset.camera.fov }}
      dpr={preset.dpr}
      frameloop={reducedMotion ? "demand" : "always"}
      shadows={preset.shadows}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, background: "transparent" }}
    >
      <StudioLighting mode="cinematic" />
      <HeroObjects reducedMotion={reducedMotion} />
      <Sparkles
        count={tokens.particleCount}
        scale={[7.5, 4.5, 5]}
        size={1.25}
        speed={reducedMotion ? 0 : 0.18}
        color={tokens.highlight}
        opacity={0.7}
      />
      <ReflectiveFloor />
      <ContactShadows
        position={[0, -1.08, 0]}
        opacity={0.35}
        scale={8}
        blur={2.2}
        far={3.5}
      />
      {!reducedMotion ? (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.28} luminanceThreshold={0.72} luminanceSmoothing={0.8} />
        </EffectComposer>
      ) : null}
    </Canvas>
  );
}

export default function HeroScene() {
  const fallback = (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(circle at 50% 45%, rgba(37,99,235,.16), transparent 58%)",
      }}
    />
  );

  return (
    <SceneBoundary fallback={fallback}>
      <SceneProvider name="hero">
        <HeroCanvas />
      </SceneProvider>
    </SceneBoundary>
  );
}
