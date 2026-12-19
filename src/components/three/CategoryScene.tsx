"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Float, Sparkles } from "@react-three/drei";
import type { ProductCategory } from "@/types/product";
import { useNovaTokens } from "@/hooks/use-nova-tokens";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { SceneBoundary } from "./SceneBoundary";
import { SceneProvider, useScenePreset } from "./SceneProvider";
import { StudioLighting } from "./primitives/StudioLighting";

function CategoryShape({
  category,
  reducedMotion,
}: {
  category: ProductCategory;
  reducedMotion: boolean;
}) {
  const speed = reducedMotion ? 0 : 0.72;
  const floatIntensity = reducedMotion ? 0 : 0.22;
  const rotationIntensity = reducedMotion ? 0 : 0.24;

  if (category === "smartwatches") {
    return (
      <Float speed={speed} floatIntensity={floatIntensity} rotationIntensity={rotationIntensity}>
        <group>
          <mesh>
            <torusGeometry args={[0.55, 0.13, 36, 72]} />
            <meshPhysicalMaterial color="#A8E8D8" metalness={0.9} roughness={0.16} />
          </mesh>
          <mesh position={[0, 0, -0.08]}>
            <torusGeometry args={[0.39, 0.025, 16, 64]} />
            <meshStandardMaterial color="#2563EB" metalness={0.65} />
          </mesh>
        </group>
      </Float>
    );
  }

  if (category === "audio") {
    return (
      <Float speed={speed} floatIntensity={floatIntensity} rotationIntensity={rotationIntensity}>
        <group>
          {[0, 1, 2].map((index) => (
            <mesh key={index} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, index * 0.12 - 0.12]}>
              <torusGeometry args={[0.36 + index * 0.12, 0.035, 18, 64]} />
              <meshPhysicalMaterial color={index === 1 ? "#A8E8D8" : "#4382DE"} metalness={0.82} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </Float>
    );
  }

  if (category === "cameras") {
    return (
      <Float speed={speed} floatIntensity={floatIntensity} rotationIntensity={rotationIntensity}>
        <group>
          <mesh castShadow>
            <boxGeometry args={[1.05, 0.65, 0.34]} />
            <meshPhysicalMaterial color="#263746" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0, 0.22]}>
            <cylinderGeometry args={[0.24, 0.24, 0.12, 48]} />
            <meshPhysicalMaterial color="#A8E8D8" metalness={0.9} roughness={0.12} />
          </mesh>
        </group>
      </Float>
    );
  }

  if (category === "computers" || category === "displays") {
    return (
      <Float speed={speed} floatIntensity={floatIntensity} rotationIntensity={rotationIntensity}>
        <group>
          <mesh castShadow>
            <boxGeometry args={[1.25, 0.78, 0.08]} />
            <meshPhysicalMaterial color="#243747" metalness={0.72} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[1.13, 0.66]} />
            <meshStandardMaterial color="#173B58" emissive="#153E63" emissiveIntensity={0.42} />
          </mesh>
        </group>
      </Float>
    );
  }

  if (category === "gaming") {
    return (
      <Float speed={speed} floatIntensity={floatIntensity} rotationIntensity={rotationIntensity}>
        <mesh castShadow>
          <torusKnotGeometry args={[0.44, 0.14, 100, 18]} />
          <meshPhysicalMaterial color="#2563EB" metalness={0.9} roughness={0.16} />
        </mesh>
      </Float>
    );
  }

  if (category === "networking") {
    return (
      <Float speed={speed} floatIntensity={floatIntensity} rotationIntensity={rotationIntensity}>
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.42, 0.52, 0.95, 6]} />
            <meshPhysicalMaterial color="#293B48" metalness={0.7} roughness={0.24} />
          </mesh>
          {[0, 1, 2].map((index) => (
            <mesh key={index} rotation={[0, 0, Math.PI / 2]} position={[0, 0.18 + index * 0.18, 0]}>
              <torusGeometry args={[0.62 + index * 0.12, 0.012, 8, 64]} />
              <meshBasicMaterial color="#60A5FA" transparent opacity={0.68} />
            </mesh>
          ))}
        </group>
      </Float>
    );
  }

  return (
    <Float speed={speed} floatIntensity={floatIntensity} rotationIntensity={rotationIntensity}>
      <mesh castShadow>
        <boxGeometry args={category === "tablets" ? [0.92, 1.18, 0.09] : [0.92, 0.24, 0.68]} />
        <meshPhysicalMaterial
          color="#1D3548"
          metalness={0.86}
          roughness={0.18}
          clearcoat={0.8}
        />
      </mesh>
    </Float>
  );
}

function InvalidateOnActivate({ active }: { active: boolean }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);

  return null;
}

function CategoryCanvas({ category, active }: { category: ProductCategory; active: boolean }) {
  const preset = useScenePreset();
  const tokens = useNovaTokens();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <Canvas
      camera={{ position: preset.camera.position, fov: preset.camera.fov }}
      dpr={preset.dpr}
      frameloop={reducedMotion || !active ? "demand" : "always"}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      style={{ position: "absolute", inset: 0, background: "transparent" }}
    >
      <InvalidateOnActivate active={active} />
      <StudioLighting mode="category" />
      <CategoryShape category={category} reducedMotion={reducedMotion} />
      <Sparkles
        count={Math.min(48, tokens.particleCount)}
        scale={[3.8, 2.3, 2.5]}
        size={1.2}
        speed={reducedMotion ? 0 : 0.12}
        color={tokens.highlight}
        opacity={0.65}
      />
    </Canvas>
  );
}

export default function CategoryScene({ category, active = true }: { category: ProductCategory; active?: boolean }) {
  return (
    <SceneBoundary
      fallback={<div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, rgba(37,99,235,.12), transparent 72%)" }} />}
    >
      <SceneProvider name="category">
        <CategoryCanvas category={category} active={active} />
      </SceneProvider>
    </SceneBoundary>
  );
}
