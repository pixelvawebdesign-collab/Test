import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const output = join(process.cwd(), "out");
const routes = [
  "index.html", "products/index.html", "search/index.html", "cart/index.html",
  "compare/index.html", "favorites/index.html", "about/index.html", "contact/index.html", "faq/index.html",
  "privacy/index.html", "terms/index.html", "new-arrivals/index.html",
  "best-sellers/index.html", "accessories/index.html", "account/index.html",
  "login/index.html", "orders/index.html", "addresses/index.html", "admin/index.html",
  "brands/apple/index.html", "brands/samsung/index.html", "categories/smartphones/index.html",
  "categories/tablets/index.html", "products/iphone-11-pro-max/index.html",
  "products/iphone-18-pro-max/index.html",
];

test("static export exists", () => {
  assert.ok(existsSync(output), "Next.js output directory 'out' is missing; run npm run build first.");
});

for (const route of routes) {
  test("exports /" + route.replace(/index\.html$/, ""), () => {
    const file = join(output, route);
    assert.ok(existsSync(file), "Missing static route: " + route);
    const html = readFileSync(file, "utf8");
    assert.match(html, /<html[^>]*lang="fa"[^>]*dir="rtl"/, "Route must be Persian RTL: " + route);
    assert.doesNotMatch(html, /<title>undefined<\/title>/i, "Invalid page title: " + route);
  });
}

test("404 page is exported", () => {
  assert.ok(existsSync(join(output, "404.html")), "Static 404 page is missing.");
});

test("site icon is exported", () => {
  assert.ok(existsSync(join(output, "icon.svg")), "Site icon is missing from static output.");
});
