"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useNovaTokens } from "@/hooks/use-nova-tokens";
import type { ScenePreset } from "@/types/scene";

type SceneName = "hero" | "category" | "product";

const SceneContext = createContext<ScenePreset>({
  camera: { position: [0, 0.4, 6.4], fov: 38 },
  lighting: "cinematic",
  dpr: [1, 1.5],
  shadows: true,
});

export function SceneProvider({
  name = "hero",
  children,
}: {
  name?: SceneName;
  children: ReactNode;
}) {
  const tokens = useNovaTokens();

  const presets: Record<SceneName, ScenePreset> = {
    hero: {
      camera: { position: [0, 0.35, tokens.heroCameraZ], fov: tokens.heroFov },
      lighting: "cinematic",
      dpr: [1, 1.5],
      shadows: true,
    },
    category: {
      camera: { position: [0, 0.25, tokens.categoryCameraZ], fov: 38 },
      lighting: "category",
      dpr: [1, 1.35],
      shadows: false,
    },
    product: {
      camera: { position: [0, 0.65, tokens.productCameraZ], fov: 34 },
      lighting: "studio",
      dpr: [1, 1.5],
      shadows: true,
    },
  };

  return (
    <SceneContext.Provider value={presets[name]}>
      {children}
    </SceneContext.Provider>
  );
}

export function useScenePreset() {
  return useContext(SceneContext);
}
