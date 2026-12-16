import type { Product, ProductCategory } from "@/types/product";

const notPriced = {
  state: "placeholder" as const,
  amount: null,
  currency: null,
};

type GenericAsset = {
  slug: string;
  title: string;
  category: ProductCategory;
  asset: string;
  updated: string;
};

const assets: readonly GenericAsset[] = [
  { slug: "modern-smartphone", title: "Smartphone", category: "smartphones", asset: "modern-smartphone", updated: "2026-12-02" },
  { slug: "retro-flip-phone", title: "Retro Flip Phone", category: "smartphones", asset: "retro-flip-phone", updated: "2026-12-02" },
  { slug: "tablet-computer", title: "Tablet Computer", category: "tablets", asset: "tablet-computer", updated: "2026-12-02" },
  { slug: "square-smartwatch", title: "Square Smartwatch", category: "smartwatches", asset: "square-smartwatch", updated: "2026-12-02" },
  { slug: "over-ear-headphones", title: "Over-Ear Headphones", category: "audio", asset: "over-ear-headphones", updated: "2026-12-02" },
  { slug: "bookshelf-speaker", title: "Bookshelf Speaker", category: "audio", asset: "bookshelf-speaker", updated: "2026-12-02" },
  { slug: "portable-speaker", title: "Portable Bluetooth Speaker", category: "audio", asset: "portable-speaker", updated: "2026-12-02" },
  { slug: "smart-speaker", title: "Smart Speaker", category: "audio", asset: "smart-speaker", updated: "2026-12-02" },
  { slug: "studio-condenser-microphone", title: "Studio Microphone", category: "audio", asset: "studio-condenser-microphone", updated: "2026-12-02" },
  { slug: "audio-mixing-console", title: "Audio Mixing Console", category: "audio", asset: "audio-mixing-console", updated: "2026-12-02" },
  { slug: "dj-controller", title: "DJ Controller", category: "audio", asset: "dj-controller", updated: "2026-12-02" },
  { slug: "turntable-record-player", title: "Turntable Record Player", category: "audio", asset: "turntable-record-player", updated: "2026-12-02" },
  { slug: "action-camera", title: "Action Camera", category: "cameras", asset: "action-camera", updated: "2026-12-02" },
  { slug: "dslr-camera", title: "DSLR Camera", category: "cameras", asset: "dslr-camera", updated: "2026-12-02" },
  { slug: "instant-camera", title: "Instant Camera", category: "cameras", asset: "instant-camera", updated: "2026-12-02" },
  { slug: "professional-video-camera", title: "Professional Video Camera", category: "cameras", asset: "professional-video-camera", updated: "2026-12-09" },
  { slug: "camcorder", title: "Camcorder", category: "cameras", asset: "camcorder", updated: "2026-12-02" },
  { slug: "quadcopter-drone", title: "Camera Drone", category: "cameras", asset: "quadcopter-drone", updated: "2026-12-09" },
  { slug: "open-laptop-computer", title: "Laptop Computer", category: "computers", asset: "open-laptop-computer", updated: "2026-12-02" },
  { slug: "desktop-computer-monitor", title: "Desktop Monitor", category: "computers", asset: "desktop-computer-monitor", updated: "2026-12-02" },
  { slug: "mechanical-keyboard", title: "Mechanical Keyboard", category: "computers", asset: "mechanical-keyboard", updated: "2026-12-02" },
  { slug: "wireless-computer-mouse", title: "Wireless Computer Mouse", category: "computers", asset: "wireless-computer-mouse", updated: "2026-12-02" },
  { slug: "webcam", title: "Webcam", category: "computers", asset: "webcam", updated: "2026-12-02" },
  { slug: "desktop-inkjet-printer", title: "Desktop Inkjet Printer", category: "computers", asset: "desktop-inkjet-printer", updated: "2026-12-02" },
  { slug: "gaming-pc-tower", title: "Gaming PC Tower", category: "gaming", asset: "gaming-pc-tower", updated: "2026-12-02" },
  { slug: "home-game-console", title: "Home Game Console", category: "gaming", asset: "home-game-console", updated: "2026-12-02" },
  { slug: "retro-handheld-game-console", title: "Handheld Game Console", category: "gaming", asset: "retro-handheld-game-console", updated: "2026-12-02" },
  { slug: "wireless-game-controller", title: "Wireless Game Controller", category: "gaming", asset: "wireless-game-controller", updated: "2026-12-02" },
  { slug: "vr-headset", title: "VR Headset", category: "gaming", asset: "vr-headset", updated: "2026-12-02" },
  { slug: "rgb-gaming-mouse", title: "RGB Gaming Mouse", category: "gaming", asset: "rgb-gaming-mouse", updated: "2026-12-09" },
  { slug: "wireless-router", title: "Wireless Router", category: "networking", asset: "wireless-router", updated: "2026-12-02" },
  { slug: "flat-screen-tv", title: "Flat Screen TV", category: "displays", asset: "flat-screen-tv", updated: "2026-12-02" },
];

function toProduct(item: GenericAsset): Product {
  const png = `https://mint.gg/free-3d-models/png/${item.asset}.png?v=${item.updated}`;
  const page = `https://mint.gg/free-3d-models/${item.asset}`;
  const titleFa = item.title;

  return {
    id: `generic-${item.slug}`,
    slug: `reference-${item.slug}`,
    brand: "Generic",
    model: `Generic ${item.title}`,
    name: `${titleFa} — نمونه عمومی`,
    category: item.category,
    summary: "ورودی مرجع برای گسترش کاتالوگ NOVA. تصویر، رندر سه‌بعدی PNG شفاف و عمومی است و به برند یا مدل تجاری مشخصی نسبت داده نمی‌شود؛ مشخصات، قیمت و موجودی تا زمان تأیید ثبت نشده‌اند.",
    colors: [],
    variants: [],
    specifications: [],
    price: notPriced,
    availability: "unknown",
    image: png,
    gallery: [png],
    model3d: null,
    imageKind: "generic-cc0",
    source: {
      label: `Mint — ${titleFa} 3D model`,
      url: page,
      checkedAt: "2026-12-16",
    },
    imageSource: {
      label: `Mint — ${titleFa} transparent PNG`,
      url: "https://mint.gg/free-3d-models/png/collection/tech-and-office-electronics",
      license: "CC0 1.0 Universal. Mint states that these 1200 × 1200 PNG cutouts may be used, modified and redistributed commercially without attribution. Generic 3D reference render; not a photograph of a specific manufacturer model.",
      dimensions: "1200 × 1200 px, transparent background",
    },
    seo: {
      title: `${titleFa} — نمونه عمومی | NOVA`,
      description: `تصویر مرجع عمومی ${titleFa} با پس‌زمینه شفاف؛ مشخصات و قیمت تجاری تأیید نشده است.`,
    },
  };
}

export const genericProducts: readonly Product[] = assets.map(toProduct);
