export const HEADER_SCHEMA_VERSION = 1 as const;

export type HeaderLayoutPreset =
  | "classic"
  | "centered-logo"
  | "split-navigation"
  | "minimal"
  | "commerce-focused"
  | "cinematic-nova";

export type HeaderZoneKind =
  | "logo"
  | "primary-navigation"
  | "search"
  | "utility-actions"
  | "custom-content";

export type ResponsiveVisibility =
  | "all"
  | "desktop"
  | "tablet"
  | "mobile"
  | "desktop-tablet"
  | "custom";

export type HeaderVisibility = {
  mode: ResponsiveVisibility;
  minWidth?: number;
  maxWidth?: number;
};

export type HeaderZone = {
  id: string;
  kind: HeaderZoneKind;
  enabled: boolean;
  order: number;
  visibility: HeaderVisibility;
};

export type NavigationBadge = {
  kind: "new" | "hot" | "sale" | "featured" | "custom";
  text: string;
  background: string;
  color: string;
  border?: string;
  size: "sm" | "md" | "lg";
  shape: "pill" | "rounded" | "square";
  animated: boolean;
  visible: boolean;
};

export type NavigationItemBase = {
  id: string;
  titleFa: string;
  titleEn?: string;
  description?: string;
  icon?: string;
  iconPosition?: "start" | "end";
  label?: string;
  badge?: NavigationBadge;
  tooltip?: string;
  enabled: boolean;
  visibility: HeaderVisibility;
  parentId: string | null;
  order: number;
  openInNewTab?: boolean;
};

export type NavigationLinkItem = NavigationItemBase & {
  type: "link" | "external-link";
  href: string;
};

export type NavigationDropdownItem = NavigationItemBase & {
  type: "dropdown";
};

export type NavigationMegaMenuItem = NavigationItemBase & {
  type: "mega-menu";
  menuId: string;
};

export type NavigationActionItem = NavigationItemBase & {
  type: "action";
  actionId: string;
};

export type NavigationComponentSlotItem = NavigationItemBase & {
  type: "component-slot";
  componentKey: string;
};

export type NavigationItem =
  | NavigationLinkItem
  | NavigationDropdownItem
  | NavigationMegaMenuItem
  | NavigationActionItem
  | NavigationComponentSlotItem;

export type MenuHeadingBlock = {
  id: string;
  type: "heading";
  text: string;
  level: 2 | 3 | 4;
};

export type MenuTextBlock = {
  id: string;
  type: "text";
  text: string;
};

export type MenuLinkListBlock = {
  id: string;
  type: "link-list";
  title?: string;
  links: Array<{ id: string; label: string; href: string; icon?: string }>;
};

export type MenuImageBlock = {
  id: string;
  type: "image" | "image-caption";
  src: string;
  alt: string;
  caption?: string;
  href?: string;
};

export type MenuBannerBlock = {
  id: string;
  type: "banner";
  desktopImage: string;
  mobileImage?: string;
  alt: string;
  title?: string;
  subtitle?: string;
  ctaText?: string;
  ctaHref?: string;
};

export type MenuProductBlock = {
  id: string;
  type: "product-card" | "product-collection";
  productIds: string[];
  showPrice: boolean;
  showDescription: boolean;
};

export type MenuDividerBlock = {
  id: string;
  type: "divider" | "spacer";
};

export type MenuCtaBlock = {
  id: string;
  type: "cta";
  text: string;
  href: string;
  icon?: string;
};

export type MenuContentBlock =
  | MenuHeadingBlock
  | MenuTextBlock
  | MenuLinkListBlock
  | MenuImageBlock
  | MenuBannerBlock
  | MenuProductBlock
  | MenuDividerBlock
  | MenuCtaBlock;

export type MegaMenuColumn = {
  id: string;
  title?: string;
  description?: string;
  icon?: string;
  width: number;
  align: "start" | "center" | "end";
  background?: string;
  spacing: number;
  blocks: MenuContentBlock[];
};

export type MegaMenuConfiguration = {
  id: string;
  name: string;
  type:
    | "simple-dropdown"
    | "multi-column"
    | "image-based"
    | "product-focused"
    | "promotional"
    | "custom-structured"
    | "cinematic-nova";
  columns: MegaMenuColumn[];
  enabled: boolean;
};

export type HeaderResponsiveConfiguration = {
  breakpoints: {
    mobileMax: number;
    tabletMax: number;
  };
  desktop: {
    height: number;
    menuWidth: "content" | "wide" | "full";
    itemSpacing: number;
    hoverToOpen: boolean;
  };
  mobile: {
    height: number;
    logoSize: number;
    drawerDirection: "inline-start" | "inline-end";
    drawerWidth: "full" | "wide" | "compact";
    accordion: boolean;
    itemSpacing: number;
  };
};

export type HeaderStyleConfiguration = {
  background: string;
  surface: string;
  border: string;
  text: string;
  mutedText: string;
  accent: string;
  radius: number;
  shadow: "none" | "subtle" | "medium" | "strong";
  fontFamily: "project-default" | "vazirmatn" | "display";
};

export type HeaderMotionConfiguration = {
  preset:
    | "fade"
    | "slide"
    | "scale"
    | "reveal"
    | "stagger"
    | "cinematic-reveal"
    | "minimal";
  durationMs: number;
  delayMs: number;
  staggerMs: number;
  easing: "standard" | "emphasized" | "linear";
  enabled: boolean;
};

export type HeaderConfiguration = {
  schemaVersion: typeof HEADER_SCHEMA_VERSION;
  revision: number;
  enabled: boolean;
  layout: HeaderLayoutPreset;
  general: {
    height: number;
    maxWidth: number;
    alignment: "start" | "center" | "end" | "space-between";
    sticky: boolean;
    transparent: boolean;
    showOnScroll: boolean;
    border: boolean;
    shadow: boolean;
  };
  zones: HeaderZone[];
  navigation: NavigationItem[];
  megaMenus: MegaMenuConfiguration[];
  responsive: HeaderResponsiveConfiguration;
  style: HeaderStyleConfiguration;
  motion: HeaderMotionConfiguration;
};

export type PublishedHeaderVersion = {
  id: string;
  version: number;
  createdAt: string;
  author?: string;
  summary: string;
  status: "draft" | "published" | "restored";
  configuration: HeaderConfiguration;
};

export type HeaderValidationIssue = {
  path: string;
  code:
    | "invalid-type"
    | "missing-field"
    | "unsupported-version"
    | "duplicate-id"
    | "invalid-reference"
    | "invalid-hierarchy"
    | "invalid-url"
    | "invalid-value"
    | "unsupported-block";
  message: string;
  severity: "error" | "warning";
};

export type HeaderValidationResult =
  | { valid: true; issues: HeaderValidationIssue[]; value: HeaderConfiguration }
  | { valid: false; issues: HeaderValidationIssue[] };
