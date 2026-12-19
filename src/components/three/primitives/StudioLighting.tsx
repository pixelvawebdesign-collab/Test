"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useNovaTokens } from "@/hooks/use-nova-tokens";
import type { SceneLighting } from "@/types/scene";

export function StudioLighting({
  mode = "studio",
}: {
  mode?: SceneLighting;
}) {
  const tokens = useNovaTokens();
  const keyIntensity = mode === "cinematic" ? tokens.lightIntensity * 1.35 : tokens.lightIntensity;

  return (
    <>
      <ambientLight intensity={mode === "studio" ? 0.55 : 0.32} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={keyIntensity}
        castShadow
        color="#FFFFFF"
      />
      <directionalLight
        position={[-4, 2, -3]}
        intensity={0.65}
        color={tokens.highlight}
      />
      <pointLight position={[0, -1, 3]} intensity={0.35} color={tokens.accent} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={mode === "category" ? 1.2 : 2}
          position={[0, 5, -2]}
          scale={[9, 3, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          position={[4, 1, 2]}
          scale={2}
        />
      </Environment>
    </>
  );
}
