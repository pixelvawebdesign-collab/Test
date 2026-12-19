export type SceneLighting = "studio" | "cinematic" | "category";

export type ScenePreset = {
  camera: {
    position: [number, number, number];
    fov: number;
  };
  lighting: SceneLighting;
  dpr: [number, number];
  shadows: boolean;
};
