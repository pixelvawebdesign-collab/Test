import tokens from "@/design-tokens/tokens.json";

export function useNovaTokens() {
  return {
    background: tokens.scene.background.$value,
    accent: tokens.scene.accent.$value,
    highlight: tokens.scene.highlight.$value,
    heroCameraZ: tokens.scene.camera.heroZ.$value,
    heroFov: tokens.scene.camera.heroFov.$value,
    categoryCameraZ: tokens.scene.camera.categoryZ.$value,
    productCameraZ: tokens.scene.camera.productZ.$value,
    lightIntensity: tokens.scene.lightIntensity.$value,
    particleCount: tokens.scene.particleCount.$value,
  };
}
