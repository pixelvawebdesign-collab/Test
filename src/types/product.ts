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
  "Canon",
  "GoPro",
  "DJI",
  "Sony",
  "JBL",
  "ASUS",
  "PlayStation",
  "TP-Link",
  "UGREEN",
  "Spigen",
  "Belkin",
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

export type ProductPriceCondition = "new" | "used" | "refurbished" | "unknown";
export type ProductPriceConfidence = "high" | "medium" | "low" | "unverified";

export interface ProductPricing {
  amountToman: number | null;
  currency: "IRR_TOMAN";
  pricingType: "market-estimate";
  researchedAt: string | null;
  sourceUrls: readonly string[];
  condition: ProductPriceCondition;
  configuration: string | null;
  confidence: ProductPriceConfidence;
}

export interface ProductImage {
  url: string;
  alt: string;
  sourceUrl: string;
  sourceName: string;
  license: string | null;
  /** True only after a human has checked exact-model identity, file integrity and reuse rights. */
  verified: boolean;
}

export interface ProductResearch {
  manufacturerUrl: string | null;
  specificationSources: readonly string[];
  imageSources: readonly string[];
  pricingSources: readonly string[];
  researchedAt: string;
  verificationStatus: "verified" | "partially-verified" | "unverified";
}



export type DeviceModelType = "smartphone" | "tablet" | "smartwatch" | "audio";

/** A concrete manufacturer device model; never a family-level guess. */
export interface DeviceModel {
  id: string;
  manufacturer: ProductBrand;
  family: string;
  model: string;
  deviceType: DeviceModelType;
  releaseYear: number;
  /** Manufacturer model number when the source identifies a concrete regional hardware code. */
  modelNumber?: string;
  /** Primary manufacturer reference for model identity and specifications. */
  sourceUrl: string;
  sourceName: string;
  checkedAt: string;
}

export type CompatibilityStatus = "verified" | "unverified" | "incompatible";

/** Describes the nature of the verified relationship; it is not inferred from ports or branding. */
export type CompatibilityRelationType =
  | "physical-fit"
  | "charging-protocol"
  | "input-accessory"
  | "device-specific-kit";

export interface CompatibilityEvidence {
  sourceUrl: string;
  sourceName: string;
  evidenceType: "manufacturer-compatibility" | "manufacturer-device-reference";
  checkedAt: string;
  /** Short factual statement grounded in the cited manufacturer page. */
  statement: string;
}

/** Exact accessory SKU ↔ exact device-model relationship with traceable evidence. */
export interface AccessoryCompatibility {
  productId: string;
  deviceId: string;
  status: CompatibilityStatus;
  relationType: CompatibilityRelationType;
  evidence: readonly CompatibilityEvidence[];
  notes?: string;
}

export type Product = {
  id: string;
  /** Manufacturer SKU / MPN for exact catalog and compatibility matching. */
  sku?: string;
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
  /** Every page the specifications were taken from, primary first. */
  specificationSources?: readonly string[];
  /** Legacy placeholder retained while existing UI integrations migrate. */
  price: {
    state: "placeholder";
    amount: null;
    currency: null;
  };
  /** Canonical Iranian-market pricing metadata. Unverified prices must remain null. */
  pricing?: ProductPricing;
  /** Per-file provenance. verified remains false until the asset passes human review. */
  imageMetadata?: readonly ProductImage[];
  /** Durable research and verification provenance. */
  research?: ProductResearch;
  availability: "unknown";
  image: string | null;
  imageKind?: "generic-cc0" | "brand-official-cutout" | "brand-product-cutout" | "brand-official-product-photo";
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
