import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tokens = JSON.parse(readFileSync("src/design-tokens/tokens.json", "utf8"));
const css = readFileSync("src/styles/generated/tokens.css", "utf8");
const introMotion = readFileSync("src/components/motion/cinematic-intro.module.css", "utf8");
const scrollMotion = readFileSync("src/components/motion/scroll-progress.module.css", "utf8");
const headerStyles = readFileSync("src/components/layout/store-header.module.css", "utf8");
const productCardStyles = readFileSync("src/components/product/product-card.module.css", "utf8");

function luminance(hex) {
  const channels = hex.replace("#", "").match(/.{2}/g).map((part) => parseInt(part, 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function value(path) {
  return path.split(".").reduce((current, key) => current[key], tokens).$value;
}

test("hybrid semantic color roles are defined", () => {
  assert.equal(value("color.background.canvas"), "#090D12");
  assert.equal(value("color.background.hero"), "#090D12");
  assert.equal(value("color.surface.default"), "#111923");
  assert.equal(value("color.surface.inverse"), "#202C38");
  assert.equal(value("color.text.onDark"), "#F7F9FA");
  assert.equal(value("color.focus.ring"), "#43D9E8");
  assert.equal(value("color.status.info"), "#43D9E8");
  assert.equal(value("color.bg.canvas"), "#090D12");
  assert.equal(value("color.bg.section"), "#111923");
  assert.equal(value("color.surface.primary"), "#111923");
  assert.equal(value("color.surface.secondary"), "#202C38");
  assert.equal(value("color.surface.elevated"), "#293846");
  assert.equal(value("color.accent.hover"), "#6BE5EF");
  assert.equal(value("color.status.success"), "#A7F06B");
  assert.equal(value("color.border.divider"), "rgba(233, 238, 242, 0.12)");
  assert.equal(value("color.divider"), "rgba(233, 238, 242, 0.12)");
  assert.equal(value("motion.distance.hover"), "2px");
  assert.equal(value("motion.distance.menu"), "6px");
});

test("approved NOVA brand palette remains stable", () => {
  assert.equal(value("color.brand.obsidian"), "#090D12");
  assert.equal(value("color.brand.graphite"), "#111923");
  assert.equal(value("color.brand.steel"), "#202C38");
  assert.equal(value("color.brand.mist"), "#E9EEF2");
  assert.equal(value("color.brand.snow"), "#F7F9FA");
  assert.equal(value("color.brand.electric"), "#43D9E8");
  assert.equal(value("color.brand.signal"), "#A7F06B");
  assert.equal(value("color.brand.muted"), "#8494A4");
});

test("semantic tokens are present in generated CSS", () => {
  for (const [name, expected] of [
    ["--color-background-canvas", "#090d12"],
    ["--color-background-hero", "#090d12"],
    ["--color-surface-default", "#111923"],
    ["--color-surface-inverse", "#202c38"],
    ["--color-text-on-dark", "#f7f9fa"],
    ["--color-focus-ring", "#43d9e8"],
    ["--color-status-info", "#43d9e8"],
    ["--color-bg-canvas", "#090d12"],
    ["--color-bg-section", "#111923"],
    ["--color-surface-primary", "#111923"],
    ["--color-surface-secondary", "#202c38"],
    ["--color-surface-elevated", "#293846"],
    ["--color-accent-hover", "#6be5ef"],
    ["--color-status-success", "#a7f06b"],
    ["--color-divider", "rgba(233, 238, 242, 0.12)"],
    ["--motion-distance-hover", "2px"],
    ["--motion-distance-menu", "6px"],
  ]) {
    assert.ok(css.includes(`${name}: ${expected};`), `Missing or incorrect generated token: ${name}`);
  }
});

test("scene palette follows the NOVA identity", () => {
  assert.equal(value("scene.background"), "#090D12");
  assert.equal(value("scene.accent"), "#43D9E8");
  assert.equal(value("scene.highlight"), "#A7F06B");
  assert.match(css, /--scene-background: #090d12;/);
  assert.match(css, /--scene-accent: #43d9e8;/);
  assert.match(css, /--scene-highlight: #a7f06b;/);
});

test("cinematic intro and scroll feedback use the NOVA brand palette", () => {
  assert.match(introMotion, /var\(--color-brand-obsidian\)/);
  assert.match(introMotion, /var\(--color-brand-electric\)/);
  assert.match(introMotion, /rgb\(67 217 232 \/ 8%\)/);
  assert.match(scrollMotion, /var\(--color-accent-primary\)/);
  assert.match(scrollMotion, /var\(--color-brand-electric\)/);
  assert.match(headerStyles, /\.statusDot[\s\S]*?background: var\(--color-accent-primary\)/);
  assert.match(productCardStyles, /\.threeDBadge/);
  assert.match(productCardStyles, /rotateX\(var\(--tilt-x/);
  assert.doesNotMatch(introMotion + scrollMotion + headerStyles, /#7dd3fc|#a8e8d8|rgb\(37 99 235|rgb\(167 240 107|var\(--color-brand-signal\)/);
});

test("core text and focus color pairs meet contrast thresholds", () => {
  assert.ok(contrast(value("color.text.primary"), value("color.background.canvas")) >= 4.5);
  assert.ok(contrast(value("color.text.secondary"), value("color.background.canvas")) >= 4.5);
  assert.ok(contrast(value("color.dark.text.primary"), value("color.dark.background.base")) >= 4.5);
  assert.ok(contrast(value("color.dark.text.secondary"), value("color.dark.background.base")) >= 4.5);
  assert.ok(contrast(value("color.action.primary"), value("color.background.canvas")) >= 4.5);
  assert.ok(contrast(value("color.focus.ring"), value("color.background.canvas")) >= 3);
  assert.ok(contrast(value("color.status.success"), value("color.bg.canvas")) >= 4.5);
  assert.ok(contrast(value("color.text.primary"), value("color.surface.elevated")) >= 4.5);
  assert.ok(contrast(value("color.text.secondary"), value("color.bg.section")) >= 4.5);
  assert.ok(contrast(value("color.accent.primary"), value("color.bg.section")) >= 4.5);
});
