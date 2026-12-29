import type {
  ProductCategory,
  ProductSpecification,
} from "@/types/product";

export interface ProductSpecificationGroup {
  id: string;
  label: string;
  items: readonly ProductSpecification[];
}

type GroupDefinition = Omit<ProductSpecificationGroup, "items"> & {
  keywords: readonly string[];
};

const commonDeviceGroups: readonly GroupDefinition[] = [
  {
    id: "display",
    label: "نمایشگر",
    keywords: ["display", "screen", "resolution", "refresh rate", "نمایشگر", "صفحه نمایش", "رزولوشن", "روشنایی"],
  },
  {
    id: "performance",
    label: "عملکرد و پردازنده",
    keywords: ["processor", "chipset", "cpu", "gpu", "ram", "پردازنده", "تراشه", "چیپست", "پردازشگر", "رم"],
  },
  {
    id: "camera",
    label: "دوربین",
    keywords: ["camera", "photography", "sensor", "دوربین", "عکاسی", "تصویربرداری", "حسگر دوربین"],
  },
  {
    id: "battery",
    label: "باتری",
    keywords: ["battery", "capacity", "باتری", "ظرفیت باتری"],
  },
  {
    id: "charging",
    label: "شارژ",
    keywords: ["charging", "charge", "wireless power", "شارژ", "شارژر", "توان ورودی"],
  },
  {
    id: "connectivity",
    label: "ارتباطات و اتصال",
    keywords: ["connectivity", "bluetooth", "wi-fi", "wifi", "5g", "4g", "nfc", "usb", "network", "اتصال", "ارتباطات", "بلوتوث", "وای فای", "شبکه"],
  },
  {
    id: "design",
    label: "طراحی و ساخت",
    keywords: ["material", "dimensions", "weight", "design", "body", "مواد", "متریال", "ابعاد", "وزن", "بدنه", "طراحی", "ضخامت"],
  },
  {
    id: "software",
    label: "نرم‌افزار",
    keywords: ["software", "operating system", "android", "ios", "os", "سیستم عامل", "نرم افزار", "رابط کاربری"],
  },
  {
    id: "sensors",
    label: "حسگرها",
    keywords: ["sensor", "sensors", "حسگر", "سنسور"],
  },
];

const smartwatchGroups: readonly GroupDefinition[] = [
  commonDeviceGroups[0]!,
  {
    id: "health",
    label: "سلامت و تناسب اندام",
    keywords: ["health", "fitness", "heart", "sleep", "سلامت", "تناسب اندام", "خواب", "ضربان"],
  },
  commonDeviceGroups[8]!,
  commonDeviceGroups[3]!,
  commonDeviceGroups[5]!,
  commonDeviceGroups[6]!,
  {
    id: "water-resistance",
    label: "مقاومت در برابر آب",
    keywords: ["water resistance", "waterproof", "atm", "ip68", "ضد آب", "مقاومت در برابر آب"],
  },
];

const audioGroups: readonly GroupDefinition[] = [
  {
    id: "audio",
    label: "قابلیت‌های صوتی",
    keywords: ["audio", "driver", "frequency", "codec", "sound", "درایور", "صوت", "فرکانس", "کدک"],
  },
  {
    id: "noise",
    label: "کنترل نویز",
    keywords: ["anc", "noise cancellation", "noise control", "نویز", "حذف نویز"],
  },
  {
    id: "microphones",
    label: "میکروفون",
    keywords: ["microphone", "mic", "میکروفون", "میک"],
  },
  commonDeviceGroups[3]!,
  commonDeviceGroups[5]!,
  {
    id: "controls",
    label: "کنترل‌ها",
    keywords: ["control", "touch", "button", "کنترل", "لمسی", "دکمه"],
  },
  commonDeviceGroups[6]!,
];

const accessoryGroups: readonly GroupDefinition[] = [
  {
    id: "compatibility",
    label: "سازگاری",
    keywords: ["compatibility", "compatible", "supported devices", "سازگاری", "دستگاه‌های سازگار", "مدل‌های پشتیبانی"],
  },
  commonDeviceGroups[6]!,
  {
    id: "ports",
    label: "درگاه‌ها و اتصالات",
    keywords: ["port", "connector", "usb", "connector type", "درگاه", "کانکتور", "رابط"],
  },
  {
    id: "power",
    label: "توان و شارژ",
    keywords: ["power", "watt", "charging", "charge", "توان", "وات", "شارژ"],
  },
  {
    id: "dimensions",
    label: "ابعاد و وزن",
    keywords: ["dimensions", "weight", "ابعاد", "وزن"],
  },
  {
    id: "contents",
    label: "محتویات بسته",
    keywords: ["in the box", "included", "package contents", "محتویات", "اقلام همراه", "داخل جعبه"],
  },
  {
    id: "standards",
    label: "استانداردها",
    keywords: ["standard", "protocol", "pd", "pps", "qc", "استاندارد", "پروتکل"],
  },
];

const computerGroups: readonly GroupDefinition[] = [
  commonDeviceGroups[0]!,
  commonDeviceGroups[1]!,
  {
    id: "memory-storage",
    label: "حافظه و ذخیره‌سازی",
    keywords: ["memory", "storage", "ssd", "rom", "حافظه", "ذخیره سازی", "فضای ذخیره"],
  },
  commonDeviceGroups[3]!,
  commonDeviceGroups[5]!,
  {
    id: "ports",
    label: "درگاه‌ها",
    keywords: ["port", "usb", "hdmi", "thunderbolt", "درگاه", "پورت"],
  },
  commonDeviceGroups[6]!,
  commonDeviceGroups[7]!,
];

const cameraGroups: readonly GroupDefinition[] = [
  commonDeviceGroups[2]!,
  commonDeviceGroups[8]!,
  {
    id: "video",
    label: "فیلم‌برداری",
    keywords: ["video", "recording", "fps", "فیلم", "ویدئو", "ضبط"],
  },
  commonDeviceGroups[5]!,
  commonDeviceGroups[3]!,
  commonDeviceGroups[6]!,
];

const categoryGroups: Record<ProductCategory, readonly GroupDefinition[]> = {
  smartphones: commonDeviceGroups,
  tablets: commonDeviceGroups,
  smartwatches: smartwatchGroups,
  audio: audioGroups,
  accessories: accessoryGroups,
  computers: computerGroups,
  cameras: cameraGroups,
  gaming: [
    commonDeviceGroups[1]!,
    { id: "controls", label: "کنترل‌ها", keywords: ["control", "controller", "button", "کنترل", "دسته", "دکمه"] },
    { id: "audio", label: "صوت", keywords: ["audio", "sound", "صوت", "صدا"] },
    commonDeviceGroups[5]!,
    commonDeviceGroups[3]!,
  ],
  networking: [
    commonDeviceGroups[5]!,
    { id: "ports", label: "درگاه‌ها", keywords: ["port", "ethernet", "lan", "درگاه", "پورت"] },
    { id: "standards", label: "استانداردها", keywords: ["standard", "protocol", "استاندارد", "پروتکل"] },
    commonDeviceGroups[6]!,
  ],
  displays: [
    commonDeviceGroups[0]!,
    { id: "performance", label: "تصویر و نرخ نوسازی", keywords: ["refresh", "resolution", "hdr", "رزولوشن", "نرخ نوسازی", "تصویر"] },
    commonDeviceGroups[5]!,
    commonDeviceGroups[6]!,
  ],
};

const otherGroup: GroupDefinition = {
  id: "other",
  label: "سایر اطلاعات ثبت‌شده",
  keywords: [],
};

function normalizeLabel(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/[\u200c\u200f\u200e]/g, " ")
    .replace(/[ـ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Groups only the supplied product specification records. No values are inferred
 * or synthesized, and unmatched labels are preserved in one final "other" group.
 */
export function groupProductSpecifications(
  category: ProductCategory,
  specifications: readonly ProductSpecification[],
): ProductSpecificationGroup[] {
  if (specifications.length === 0) return [];

  const definitions = categoryGroups[category];
  const buckets = new Map<string, ProductSpecification[]>();
  const normalizedDefinitions = definitions.map((definition) => ({
    definition,
    keywords: definition.keywords.map(normalizeLabel),
  }));

  for (const specification of specifications) {
    const label = normalizeLabel(specification.label);
    const match = normalizedDefinitions.find(({ keywords }) =>
      keywords.some((keyword) => keyword.length > 0 && label.includes(keyword)),
    );
    const definition = match?.definition ?? otherGroup;
    const items = buckets.get(definition.id) ?? [];
    items.push(specification);
    buckets.set(definition.id, items);
  }

  return [...definitions, otherGroup]
    .filter((definition) => (buckets.get(definition.id)?.length ?? 0) > 0)
    .map((definition) => ({
      id: definition.id,
      label: definition.label,
      items: buckets.get(definition.id) ?? [],
    }));
}
