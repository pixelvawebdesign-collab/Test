export type NovaOrbitTier = "cinematic" | "balanced" | "mobile" | "static";

export type NovaOrbitProfile = {
  tier: NovaOrbitTier;
  render3D: boolean;
  cameraPosition: [number, number, number];
  fov: number;
  dpr: number;
  sceneScale: number;
  shadows: boolean;
  bloom: boolean;
  antialias: boolean;
  particles: number;
  pointerParallax: boolean;
  ambientMotion: boolean;
};

export type NovaOrbitCapabilities = {
  viewportWidth: number;
  devicePixelRatio: number;
  hardwareConcurrency: number;
  deviceMemory?: number;
  webglAvailable: boolean;
};
