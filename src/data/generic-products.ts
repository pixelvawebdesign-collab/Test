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
  imageUrl?: string;
  gallery?: readonly string[];
  hasTransparentCutout?: boolean;
  modelUrl?: string;
};

const mintImage = (asset: string, updated: string) =>
  `https://mint.gg/free-3d-models/png/${asset}.png?v=${updated}`;

const mintPage = (asset: string) => `https://mint.gg/free-3d-models/${asset}`;

const mintAngles = (asset: string) => [
  `https://mint.gg/free-3d-models/${asset}-front.webp`,
  `https://mint.gg/free-3d-models/${asset}-side.webp`,
  `https://mint.gg/free-3d-models/${asset}-back.webp`,

];

const assets: readonly GenericAsset[] = [
  { slug: "modern-smartphone", title: "Smartphone", category: "smartphones", asset: "modern-smartphone", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/c518199457892fb72669b4d09e6f72cbb579d3cec97dff3c363deb8ef4bee726" },
  { slug: "retro-flip-phone", title: "Retro Flip Phone", category: "smartphones", asset: "retro-flip-phone", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/36dd59df727ad5dfd8ed51ef174894bdbecab3e8c55cbc8d692464d459b3d857" },
  { slug: "tablet-computer", title: "Tablet Computer", category: "tablets", asset: "tablet-computer", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/85ec59abb9782081939f297f0d33f509433eed8d6d799b16062b6e154d409bb9" },
  { slug: "square-smartwatch", title: "Square Smartwatch", category: "smartwatches", asset: "square-smartwatch", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/38311b4898aa7f0b68f736133ded02715bc466981223d79816205d3746694058" },
  { slug: "over-ear-headphones", title: "Over-Ear Headphones", category: "audio", asset: "over-ear-headphones", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/8d940da35ebea244f4ff19885d57e89be420df1e8a0acaa5736a84f3f35d1a0a" },
  { slug: "bookshelf-speaker", title: "Bookshelf Speaker", category: "audio", asset: "bookshelf-speaker", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/d271c8f477d6b51456ccc6bd67dcdcece6cf3417d4313cc3d6a6b929bc1b009c" },
  { slug: "portable-speaker", title: "Portable Bluetooth Speaker", category: "audio", asset: "portable-speaker", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/4573b8c814cb552ac03e461f92c0356d67fe83bb3dbb5474b93801de42f4a460" },
  { slug: "smart-speaker", title: "Smart Speaker", category: "audio", asset: "smart-speaker", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/233cb32c0d66f7cdd14d5e83014e935a25095a14240b934c9def24db07e2dddd" },
  { slug: "studio-condenser-microphone", title: "Studio Microphone", category: "audio", asset: "studio-condenser-microphone", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/9d6c9ef85c8e63129e43deb2ec1ece72a57b1bd7c480e3b9932617a509e199c4" },
  { slug: "audio-mixing-console", title: "Audio Mixing Console", category: "audio", asset: "audio-mixing-console", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/ec51d09bce3c85cf3fbb60f6c8cd560ed9de861cc2905c04dd72411439370784" },
  { slug: "dj-controller", title: "DJ Controller", category: "audio", asset: "dj-controller", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/be47953eaf5eaff2cb6d2c88d46850460493ba8f01689c82bfba47cbc41de2a9" },
  { slug: "turntable-record-player", title: "Turntable Record Player", category: "audio", asset: "turntable-record-player", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/941bd682f4802c3969ba03e3ac7798a5e7d6e5e54f3a1f0eeac1886815182e60" },
  { slug: "action-camera", title: "Action Camera", category: "cameras", asset: "action-camera", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/d71d9ae02fe6e591380aa9637b03434d1e759cef8ad08b35d2f7366640fd85f0" },
  { slug: "dslr-camera", title: "DSLR Camera", category: "cameras", asset: "dslr-camera", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/45f15de2d2c7a75fcec0af6fe8ba571bacf1ff18066f5be2dd3eb19b096226e9" },
  { slug: "instant-camera", title: "Instant Camera", category: "cameras", asset: "instant-camera", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/d3353a1ee89ae52f545589051da4aa2d1b0365616a1b13131430e8ee6a00f4e7" },
  { slug: "professional-video-camera", title: "Professional Video Camera", category: "cameras", asset: "professional-video-camera", updated: "2026-12-09", modelUrl: "https://cdn.mint.gg/owned-artifacts/325b204da035f72cc85e8491aaddc635514de606bf41d2caace3344ca70bc62b" },
  { slug: "camcorder", title: "Camcorder", category: "cameras", asset: "camcorder", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/34135680bc42b82184a933f917ba8e0417489e61187565035d19a9c20fd1ffa1" },
  { slug: "quadcopter-drone", title: "Camera Drone", category: "cameras", asset: "quadcopter-drone", updated: "2026-12-09", modelUrl: "https://cdn.mint.gg/owned-artifacts/b6695208b31770e2934857d0d1c4063c88bb4b76b8fc32398615f6cf5a34db98" },
  { slug: "open-laptop-computer", title: "Laptop Computer", category: "computers", asset: "open-laptop-computer", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/3751dc863ff1e4ae738ba6417746dc4daca655fd6e6d9a4dd3bee17e86bc97e8" },
  { slug: "desktop-computer-monitor", title: "Desktop Monitor", category: "computers", asset: "desktop-computer-monitor", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/0981c70cfd89a275e9318bfcc63f452666b2513064bb9c084036704d7f13adc1" },
  { slug: "mechanical-keyboard", title: "Mechanical Keyboard", category: "computers", asset: "mechanical-keyboard", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/afc0be8c6b356712eeda9d8c2473b154e9e9d1ab145fa3898b8de49c1483aaad" },
  { slug: "wireless-computer-mouse", title: "Wireless Computer Mouse", category: "computers", asset: "wireless-computer-mouse", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/954e0a69d5d8d878891b2de20ee3eb801cf44ff87c735543fe9525cd26931398" },
  { slug: "webcam", title: "Webcam", category: "computers", asset: "webcam", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/6d19550345a505e33b0cbcb3d6a24128467be57922552593428b20c99e43b3f5" },
  { slug: "desktop-inkjet-printer", title: "Desktop Inkjet Printer", category: "computers", asset: "desktop-inkjet-printer", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/18c70f42d756ddcdd7e9fedef46499b6bdbd3e4a768a7820e1c9ad5c5fefde70" },
  { slug: "gaming-pc-tower", title: "Gaming PC Tower", category: "gaming", asset: "gaming-pc-tower", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/1bf01b200d0dbe2d966a182893864646d9e6ffba40f2020c6eb72d34f6296adc" },
  { slug: "home-game-console", title: "Home Game Console", category: "gaming", asset: "home-game-console", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/23efbc7ed5becf1001f3d9613f9c56ff3824020c5092987f9e0055aeaed32415" },
  { slug: "retro-handheld-game-console", title: "Handheld Game Console", category: "gaming", asset: "retro-handheld-game-console", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/f2a293a6324465dffb1c081d89b4512f48d47f6e8666d59db04ed4a45c820275" },
  { slug: "wireless-game-controller", title: "Wireless Game Controller", category: "gaming", asset: "wireless-game-controller", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/fc4b4a68414be0ad8043010a1773fbcaa042e2bb271ae650c9c58ac8496d4228" },
  { slug: "vr-headset", title: "VR Headset", category: "gaming", asset: "vr-headset", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/125db04015320ead092f99c9fd120c6c5c4f323df61698577d0bde31636461ad" },
  { slug: "rgb-gaming-mouse", title: "RGB Gaming Mouse", category: "gaming", asset: "rgb-gaming-mouse", updated: "2026-12-09", modelUrl: "https://cdn.mint.gg/owned-artifacts/48dde1763d6b1488f029602746a836baec5a073ca00b6a4b3db61087e3dcde2a" },
  { slug: "wireless-router", title: "Wireless Router", category: "networking", asset: "wireless-router", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/4a310e574dd4f968b0db8e7ddf944b90e1705b2bcb05bb82c845102fc656cf7a" },
  { slug: "flat-screen-tv", title: "Flat Screen TV", category: "displays", asset: "flat-screen-tv", updated: "2026-12-02", modelUrl: "https://cdn.mint.gg/owned-artifacts/e4f96e51d428fedb88c3b51b98f39e94413ead270a22c27e9b5eea41bfa21ea9" },

  // Verified CC0 mobile-product references with matching published GLB files.
  {
    slug: "blank-phone-case",
    title: "Blank Phone Case",
    category: "accessories",
    asset: "blank-phone-case",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/blank-phone-case-front.webp",
      "https://mint.gg/free-3d-models/blank-phone-case-side.webp",
      "https://mint.gg/free-3d-models/blank-phone-case-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/10df6e0968e9b70e8acb6a13579f04c66a55e3f2ec60e3155cf68cae647b2bb1",
  },
  {
    slug: "power-bank",
    title: "Power Bank",
    category: "accessories",
    asset: "power-bank",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/power-bank-front.webp",
      "https://mint.gg/free-3d-models/power-bank-side.webp",
      "https://mint.gg/free-3d-models/power-bank-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/237b6cbb8f1a38a30fdc903402a0f863a5bd70369ba90aaa785caef2bde47dce",
  },
  {
    slug: "wireless-earbuds-case",
    title: "Wireless Earbuds Charging Case",
    category: "accessories",
    asset: "wireless-earbuds-case",
    updated: "2026-12-02",
    gallery: [
      "https://mint.gg/free-3d-models/wireless-earbuds-case-front.webp",
      "https://mint.gg/free-3d-models/wireless-earbuds-case-side.webp",
      "https://mint.gg/free-3d-models/wireless-earbuds-case-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/cb56f926e6861031c21064886af558eff4df1943d86dfde87335842dbd5f9ade",
  },
  {
    slug: "smartphone-desk-stand",
    title: "Smartphone Desk Stand",
    category: "accessories",
    asset: "smartphone-desk-stand",
    updated: "2026-12-18",
    imageUrl: "https://mint.gg/free-3d-models/smartphone-desk-stand.webp",
    hasTransparentCutout: false,
    gallery: [
      "https://mint.gg/free-3d-models/smartphone-desk-stand-front.webp",
      "https://mint.gg/free-3d-models/smartphone-desk-stand-side.webp",
      "https://mint.gg/free-3d-models/smartphone-desk-stand-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/61f9f60814954200259c91dee3775a8ff61cc0269bf7a02ef6c19ca77e3b1603",
  },
  {
    slug: "foldable-smartphone",
    title: "Foldable Smartphone",
    category: "smartphones",
    asset: "foldable-smartphone",
    updated: "2026-12-18",
    imageUrl: "https://mint.gg/free-3d-models/foldable-smartphone.webp",
    hasTransparentCutout: false,
    gallery: [
      "https://mint.gg/free-3d-models/foldable-smartphone-front.webp",
      "https://mint.gg/free-3d-models/foldable-smartphone-side.webp",
      "https://mint.gg/free-3d-models/foldable-smartphone-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/6dea9a6d60f734445f23d8a64885dc3e7437f2c1d96c2156f53ea3ece81f5a20",
  },
  {
    slug: "mobile-phone",
    title: "Mobile Phone",
    category: "smartphones",
    asset: "mobile-phone",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/mobile-phone-front.webp",
      "https://mint.gg/free-3d-models/mobile-phone-side.webp",
      "https://mint.gg/free-3d-models/mobile-phone-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/ec7f5b6d79656671c37aaf863fd7a62217c9797d8bd777b9098d5b166f30bc88",
  },
  {
    slug: "round-smartwatch",
    title: "Round Smartwatch",
    category: "smartwatches",
    asset: "round-smartwatch",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/round-smartwatch-front.webp",
      "https://mint.gg/free-3d-models/round-smartwatch-side.webp",
      "https://mint.gg/free-3d-models/round-smartwatch-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/e5ae0de91596582df8be4a05395760c3f5460cb51d3ed07a58a89dbd8f475814",
  },
  {
    slug: "gaming-headset",
    title: "Gaming Headset",
    category: "audio",
    asset: "gaming-headset",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/gaming-headset-front.webp",
      "https://mint.gg/free-3d-models/gaming-headset-side.webp",
      "https://mint.gg/free-3d-models/gaming-headset-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/72f0f72d46d562e50d069cb79c639f3d53044390b8adab5ca019ed1e3a65056a",
  },
  {
    slug: "camera-tripod",
    title: "Camera Tripod",
    category: "cameras",
    asset: "camera-tripod",
    updated: "2026-12-18",
    imageUrl: "https://mint.gg/free-3d-models/camera-tripod.webp",
    hasTransparentCutout: false,
    gallery: [
      "https://mint.gg/free-3d-models/camera-tripod-front.webp",
      "https://mint.gg/free-3d-models/camera-tripod-side.webp",
      "https://mint.gg/free-3d-models/camera-tripod-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/0db1a4d7179b88472f5feebd2fbe73f32c4e72a1fd53fb60645011c4a9111613",
  },
  {
    slug: "mirrorless-camera",
    title: "Mirrorless Camera",
    category: "cameras",
    asset: "mirrorless-camera",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/mirrorless-camera-front.webp",
      "https://mint.gg/free-3d-models/mirrorless-camera-side.webp",
      "https://mint.gg/free-3d-models/mirrorless-camera-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/5c935d0c6f1a0699d4059cdb2555968d23dce9e0dd749984e660ecee65cf38c8",
  },
  {
    slug: "point-and-shoot-camera",
    title: "Point and Shoot Camera",
    category: "cameras",
    asset: "point-and-shoot-camera",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/point-and-shoot-camera-front.webp",
      "https://mint.gg/free-3d-models/point-and-shoot-camera-side.webp",
      "https://mint.gg/free-3d-models/point-and-shoot-camera-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/689fcc9bbd1a3c1b1926c04d45f74f9c4f2db2f5cf02c2a45bcbafe095c389c9",
  },
  {
    slug: "soundbar-speaker",
    title: "Soundbar Speaker",
    category: "audio",
    asset: "soundbar-speaker",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/soundbar-speaker-front.webp",
      "https://mint.gg/free-3d-models/soundbar-speaker-side.webp",
      "https://mint.gg/free-3d-models/soundbar-speaker-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/e98c687b5524d176a4f40ebe03eb4a4970619521a51663570ee1cef64ca9cdd9",
  },
  {
    slug: "telephoto-camera-lens",
    title: "Telephoto Camera Lens",
    category: "cameras",
    asset: "telephoto-camera-lens",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/telephoto-camera-lens-front.webp",
      "https://mint.gg/free-3d-models/telephoto-camera-lens-side.webp",
      "https://mint.gg/free-3d-models/telephoto-camera-lens-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/d6b886c77e16f63b6594a5b8e79950aa822f19d46cd659c4b990b3a2e69d662f",
  },
  {
    slug: "tv-remote-control",
    title: "TV Remote Control",
    category: "displays",
    asset: "tv-remote-control",
    updated: "2026-12-18",
    gallery: [
      "https://mint.gg/free-3d-models/tv-remote-control-front.webp",
      "https://mint.gg/free-3d-models/tv-remote-control-side.webp",
      "https://mint.gg/free-3d-models/tv-remote-control-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/74d8a3a4784a42f22b914734368aa5259c30c1163a3a841fc5b3c700793109c8",
  },
  {
    slug: "white-game-controller",
    title: "White Game Controller",
    category: "gaming",
    asset: "white-game-controller",
    updated: "2026-12-18",
    imageUrl: "https://mint.gg/free-3d-models/white-game-controller.webp",
    hasTransparentCutout: false,
    gallery: [
      "https://mint.gg/free-3d-models/white-game-controller-front.webp",
      "https://mint.gg/free-3d-models/white-game-controller-side.webp",
      "https://mint.gg/free-3d-models/white-game-controller-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/8d6957ac32f0505dd6e6dc92c8c6563b12329a01ce5dec67a442dc3a8694663b",
  },
  {
    slug: "white-wireless-headphones",
    title: "White Wireless Headphones",
    category: "audio",
    asset: "white-wireless-headphones",
    updated: "2026-12-18",
    imageUrl: "https://mint.gg/free-3d-models/white-wireless-headphones.webp",
    hasTransparentCutout: false,
    gallery: [
      "https://mint.gg/free-3d-models/white-wireless-headphones-front.webp",
      "https://mint.gg/free-3d-models/white-wireless-headphones-side.webp",
      "https://mint.gg/free-3d-models/white-wireless-headphones-back.webp",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/13ea314990d3cd6d547694513eca5215c22f8c3e155985b1b308fe6e541e0b87",
  },
  {
    slug: "mechanical-pencil",
    title: "Mechanical Pencil",
    category: "accessories",
    asset: "mechanical-pencil",
    updated: "2026-12-19",
    imageUrl: "https://mint.gg/free-3d-models/png/mechanical-pencil.png?v=2026-12-18",
    hasTransparentCutout: true,
    gallery: [
      "https://mint.gg/free-3d-models/png/mechanical-pencil.png?v=2026-12-18",
      "https://mint.gg/free-3d-models/png/mechanical-pencil-side.png?v=2026-12-18",
    ],
    modelUrl: "https://cdn.mint.gg/owned-artifacts/9520795e02f0c80c50dc28a67dfe00c997918a870311d604413ee0fda24cbee4",
  },

];

function toProduct(item: GenericAsset): Product {
  const page = mintPage(item.asset);
  const usesTransparentCutout = item.hasTransparentCutout !== false && !item.imageUrl;
  const image = item.imageUrl ?? mintImage(item.asset, item.updated);
  const gallery = item.gallery?.length ? item.gallery : mintAngles(item.asset);
  const titleFa = item.title;
  const assetLicense =
    "CC0 1.0 Universal. Mint publishes this generic 3D model and its included textures for commercial use, modification and redistribution without attribution. This is an unbranded reference asset and does not represent a specific manufacturer device.";

  return {
    id: `generic-${item.slug}`,
    slug: `reference-${item.slug}`,
    brand: "Generic",
    model: `Generic ${item.title}`,
    name: `${titleFa} — نمونه عمومی`,
    category: item.category,
    summary: `مدل مرجع سه‌بعدی عمومی ${titleFa} با تصویر و گالری چندزاویه‌ای منطبق؛ این کالا نمونه‌ی بدون برند است و به محصول تجاری مشخصی نسبت داده نمی‌شود.`,
    colors: [],
    variants: [],
    specifications: [],
    price: notPriced,
    availability: "unknown",
    image,
    gallery: [image, ...gallery],
    model3d: {
      url:
        item.modelUrl ??
        `https://mint.gg/free-3d-models/download/${item.asset}.glb`,
      sourceUrl: page,
      license: assetLicense,
    },
    imageKind: "generic-cc0",
    source: {
      label: `Mint — ${titleFa} CC0 3D model`,
      url: page,
      checkedAt: "2026-12-19",
    },
    imageSource: {
      label: `Mint — ${titleFa} 3D-rendered product media`,
      url: page,
      license: assetLicense,
      dimensions: usesTransparentCutout
        ? "1200 × 1200 px PNG, transparent alpha channel; separately linked angle renders"
        : "Rendered WebP product views on a neutral background; exact dimensions are published on the source page",
    },
    seo: {
      title: `${titleFa} — نمونه عمومی | NOVA`,
      description: `تصویر شفاف یا گالری چندزاویه‌ای و مدل سه‌بعدی مرجع عمومی ${titleFa}؛ بدون انتساب به برند یا مدل تجاری.`,
    },
  };
}

export const genericProducts: readonly Product[] = assets.map(toProduct);
