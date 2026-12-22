export const PRODUCT_CATEGORIES = [
  "smartphones",
  "tablets",
  "smartwatches",
  "audio",
  "accessories",
  "computers",
  "cameras",
  "gaming",
  "networking",
  "displays",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const PRODUCT_BRANDS = [
  "Apple",
  "Samsung",
  "Xiaomi",
  "Google",
  "OnePlus",
  "Nothing",
  "CMF",
  "Anker",
  "Generic",
] as const;

export type ProductBrand = (typeof PRODUCT_BRANDS)[number];

export type Product3DMaterialVariant = {
  /** Stable ID used by the local configurator. */
  id: string;
  /** Human-readable variant label, verified against the model source. */
  label: string;
  /** Explicit material colour (CSS/Three.js colour representation). */
  color: string;
  /** Exact, unique GLTF node names whose materials may receive this finish. */
  meshNames: readonly string[];
  roughness?: number;
  metalness?: number;
};

export type Product3DHotspot = {
  id: string;
  title: string;
  description: string;
  /** Coordinates are authored against the product GLB's local origin. */
  position: readonly [number, number, number];
};

export type Product3DExplodedPart = {
  /** Exact, unique GLTF node name to offset from its original position. */
  meshName: string;
  label: string;
  /** Local-space offset in scene units; verify visually for each GLB. */
  offset: readonly [number, number, number];
};

export type Product3DModel = {
  /** Local GLB/GLTF URL or a trusted remote URL. */
  url: string;
  /** Original source page or written authorization reference. */
  sourceUrl: string;
  /** Explicit license or redistribution permission record. */
  license: string;
  /** Generic category-level model; never imply exact manufacturer geometry. */
  accuracy?: "exact" | "illustrative";
  /** Material controls are available only when this per-model mapping is supplied. */
  materialVariants?: readonly Product3DMaterialVariant[];
  /** Interactive markers are available only when their positions are authored for this GLB. */
  hotspots?: readonly Product3DHotspot[];
  /** Exploded view is available only for explicitly named and positioned model parts. */
  explodedParts?: readonly Product3DExplodedPart[];
};

export type ProductSpecification = {
  label: string;
  value: string;
};

export type ProductVariant = {
  id: string;
  label: string;
  value: string;
};

export type Product = {
  id: string;
  slug: string;
  brand: ProductBrand;
  model: string;
  name: string;
  category: ProductCategory;
  releaseYear?: number;
  summary: string;
  colors: readonly string[];
  variants: readonly ProductVariant[];
  specifications: readonly ProductSpecification[];
  price: {
    state: "placeholder";
    amount: null;
    currency: null;
  };
  availability: "unknown";
  image: string | null;
  imageKind?: "generic-cc0" | "brand-official-cutout" | "brand-product-cutout";
  gallery: readonly string[];
  model3d: Product3DModel | null;
  source: {
    label: string;
    url: string;
    checkedAt: string;
  };
  imageSource?: {
    label: string;
    url: string;
    license: string;
    dimensions?: string;
  };
  seo: {
    title: string;
    description: string;
  };
};
