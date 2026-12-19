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
  "Generic",
] as const;

export type ProductBrand = (typeof PRODUCT_BRANDS)[number];

export type Product3DModel = {
  /** Local GLB/GLTF URL or a trusted remote URL. */
  url: string;
  /** Original source page or written authorization reference. */
  sourceUrl: string;
  /** Explicit license or redistribution permission record. */
  license: string;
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
  imageKind?: "generic-cc0" | "brand-official-cutout";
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
