export type Product3DLightingPreset = "studio" | "soft" | "dramatic";

export type ProductViewerApi = {
  resetView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
};
