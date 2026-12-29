import type { NovaOrbitCapabilities, NovaOrbitProfile } from "./nova-orbit.types";

const STATIC_PROFILE: NovaOrbitProfile = {
  tier: "static",
  render3D: false,
  cameraPosition: [0, 0.2, 7.3],
  fov: 42,
  dpr: 1,
  sceneScale: 0.78,
  shadows: false,
  bloom: false,
  antialias: false,
  particles: 0,
  pointerParallax: false,
  ambientMotion: false,
};

export function createNovaOrbitProfile(
  capabilities: NovaOrbitCapabilities,
): NovaOrbitProfile {
  const {
    viewportWidth,
    devicePixelRatio,
    hardwareConcurrency,
    deviceMemory,
    webglAvailable,
  } = capabilities;

  if (
    !webglAvailable ||
    hardwareConcurrency <= 2 ||
    (deviceMemory !== undefined && deviceMemory <= 2)
  ) {
    return STATIC_PROFILE;
  }

  if (viewportWidth <= 760) {
    return {
      tier: "mobile",
      render3D: true,
      cameraPosition: [0, 0.26, 7.2],
      fov: 42,
      dpr: 1.1,
      sceneScale: 0.78,
      shadows: false,
      bloom: false,
      antialias: false,
      particles: 3,
      pointerParallax: false,
      ambientMotion: true,
    };
  }

  const constrained =
    viewportWidth <= 1050 ||
    devicePixelRatio > 1.8 ||
    hardwareConcurrency <= 4 ||
    (deviceMemory !== undefined && deviceMemory <= 4);

  if (constrained) {
    return {
      tier: "balanced",
      render3D: true,
      cameraPosition: [0, 0.34, 6.55],
      fov: 39,
      dpr: 1.25,
      sceneScale: 0.92,
      shadows: false,
      bloom: false,
      antialias: true,
      particles: 6,
      pointerParallax: true,
      ambientMotion: true,
    };
  }

  return {
    tier: "cinematic",
    render3D: true,
    cameraPosition: [0, 0.32, 6.15],
    fov: 38,
    dpr: 1.5,
    sceneScale: 1,
    shadows: true,
    bloom: true,
    antialias: true,
    particles: 12,
    pointerParallax: true,
    ambientMotion: true,
  };
}

export const DEFAULT_NOVA_ORBIT_PROFILE: NovaOrbitProfile = {
  tier: "balanced",
  render3D: true,
  cameraPosition: [0, 0.34, 6.55],
  fov: 39,
  dpr: 1.25,
  sceneScale: 0.92,
  shadows: false,
  bloom: false,
  antialias: true,
  particles: 6,
  pointerParallax: false,
  ambientMotion: true,
};
