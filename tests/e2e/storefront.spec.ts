import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("homepage renders the Persian RTL storefront", async ({ page }) => {
  await page.goto("./");

  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("دقت در هر جزئیات");
  await expect(page.getByRole("navigation", { name: "ناوبری اصلی" })).toBeVisible();
});

test("homepage category cards show catalog counts and sourced product imagery", async ({ page }) => {
  await page.goto("./");

  const accessories = page.getByRole("link", { name: /لوازم جانبی موبایل/ }).first();
  const audio = page.getByRole("link", { name: /صوت و هدفون/ }).first();
  await expect(accessories).toBeVisible();
  await expect(audio).toBeVisible();
  await expect(accessories).toContainText(/\d+ مدل در کاتالوگ/);
  await expect(audio).toContainText(/\d+ مدل در کاتالوگ/);

  await accessories.scrollIntoViewIfNeeded();
  await expect(page.getByText(/تصویر تأییدشده محصول|تصویر منبع سازنده • در انتظار بازبینی/).first()).toBeVisible();
});

test("the shared storefront shell is available across shopping routes", async ({ page }) => {
  for (const route of ["./", "./products/", "./cart/", "./compare/", "./favorites/", "./search/", "./finder/"]) {
    await page.goto(route);
    await expect(page.getByRole("link", { name: "NOVA، صفحه اصلی" }).first()).toBeVisible();
    await expect(page.getByRole("navigation", { name: "ناوبری اصلی" })).toBeVisible();
  }
});

test("mobile navigation exposes the primary shopping destinations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");

  await expect(page.getByRole("navigation", { name: "ناوبری موبایل" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "ناوبری موبایل" }).getByRole("link", { name: "مقایسه" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "ناوبری اصلی" })).toBeHidden();
});

test("mobile menu supports keyboard dismissal and closes after route navigation", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  // This test covers navigation, not the optional cinematic intro overlay.
  await page.addInitScript(() => {
    window.sessionStorage.setItem("nova-cinematic-intro-seen-v1", "1");
  });
  await page.goto("./");

  const trigger = page.getByRole("button", { name: "باز کردن منوی فروشگاه" });
  await trigger.click();
  const menu = page.getByRole("region", { name: "منوی اصلی فروشگاه" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: /همه محصولات/ })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.getByRole("button", { name: "باز کردن منوی فروشگاه" })).toBeFocused();

  await page.getByRole("button", { name: "باز کردن منوی فروشگاه" }).click();
  await menu.getByRole("link", { name: /لوازم جانبی موبایل/ }).click();
  await expect(page).toHaveURL(/\/categories\/accessories\/?$/);
  await expect(menu).toBeHidden();
});

test("mobile navigation fits narrow screens and keeps touch targets usable", async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto("./");
    const navigation = page.getByRole("navigation", { name: "ناوبری موبایل" });
    await expect(navigation).toBeVisible();

    const metrics = await navigation.evaluate((element) => {
      const links = Array.from(element.querySelectorAll("a"));
      const bounds = links.map((link) => link.getBoundingClientRect());
      return {
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
        minWidth: Math.min(...bounds.map((rect) => rect.width)),
        minHeight: Math.min(...bounds.map((rect) => rect.height)),
        navigationHeight: element.getBoundingClientRect().height,
        bodyPaddingBottom: Number.parseFloat(getComputedStyle(document.body).paddingBottom),
      };
    });

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.minWidth).toBeGreaterThanOrEqual(44);
    expect(metrics.minHeight).toBeGreaterThanOrEqual(44);
    expect(metrics.bodyPaddingBottom).toBeGreaterThanOrEqual(metrics.navigationHeight - 1);
  }
});

test("visitors can open the catalog from the homepage", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "فروشگاه", exact: true }).click();

  await expect(page.getByRole("heading", { level: 1 })).toContainText("محصولات");
  await expect(page.getByRole("searchbox", { name: "جست‌وجو" })).toBeVisible();
});

test("catalog search narrows the visible product list", async ({ page }) => {
  await page.goto("./products/");

  await page.getByRole("searchbox", { name: "جست‌وجو" }).fill("AirPods");
  await expect(page.getByRole("heading", { name: /AirPods/i }).first()).toBeVisible();
});

test("unpriced product keeps the same price and image-verification state across card and detail page", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("searchbox", { name: "جست‌وجو" }).fill("Xiaomi Pad 8");
  const productCard = page.locator("article").filter({ hasText: "Xiaomi Pad 8" }).first();
  await expect(productCard).toContainText("قیمت معتبر ثبت نشده");
  await expect(productCard).toContainText("عکس دقیق این مدل هنوز تأیید نشده است");

  await page.goto("./products/xiaomi-pad-8/");
  await expect(page.locator("main")).toContainText("قیمت معتبر ثبت نشده");
  await expect(page.locator("main")).toContainText("عکس دقیق این مدل هنوز تأیید نشده است");
});

test("product detail exposes data provenance and clearly labels local-only cart behavior", async ({ page }) => {
  await page.goto("./products/xiaomi-pad-8/");

  const integrity = page.getByRole("region", { name: "شفافیت اطلاعات محصول" });
  await expect(integrity).toBeVisible();
  await expect(integrity).toContainText("عکس تأییدشده");
  await expect(integrity).toContainText("منابع مشخصات");
  await expect(integrity).toContainText("قیمت ثبت نشده");
  await expect(integrity).toContainText("موجودی کالا هنوز تأیید نشده است");
  await expect(page.getByText(/سبد نمایشی فقط در همین مرورگر ذخیره می‌شود/)).toBeVisible();
  await expect(page.getByRole("button", { name: "افزودن به سبد نمایشی" })).toBeVisible();
});

test("all verified manufacturer product gallery images load", async ({ page }) => {
  test.setTimeout(600_000);
  const galleries = [
    { slug: "iphone-18-pro", count: 3 },
    { slug: "apple-watch-series-12", count: 5 },
    { slug: "xiaomi-18-pro", count: 5 },
    { slug: "galaxy-z-fold8", count: 3 },
    { slug: "galaxy-buds4", count: 5 },
    { slug: "galaxy-s26-ultra", count: 3 },
    { slug: "oneplus-15", count: 5 },
    { slug: "galaxy-watch9", count: 3 },
    { slug: "xiaomi-watch-5", count: 5 },
    { slug: "xiaomi-buds-6", count: 5 },
    { slug: "ipad-pro-m5", count: 3 },
    { slug: "galaxy-tab-s11-ultra", count: 3 },
    { slug: "pixel-11-pro", count: 3 },
    { slug: "pixel-watch-5", count: 3 },
    { slug: "pixel-buds-pro-2", count: 3 },
    { slug: "oneplus-pad-3", count: 3 },
    { slug: "oneplus-watch-3", count: 3 },
    { slug: "oneplus-buds-pro-3", count: 3 },
    { slug: "nothing-phone-4a", count: 3 },
    { slug: "nothing-ear-3", count: 3 },
    { slug: "canon-eos-90d", count: 3 },
    { slug: "canon-eos-r50", count: 3 },
    { slug: "gopro-hero13-black", count: 3 },
    { slug: "dji-mini-4-pro", count: 3 },
    { slug: "sony-wh-1000xm6", count: 3 },
    { slug: "jbl-charge-6", count: 3 },
    { slug: "apple-macbook-air-15-m4", count: 3 },
    { slug: "asus-rog-zephyrus-g14-2025", count: 3 },
    { slug: "playstation-5-slim-disc-1tb", count: 3 },
    { slug: "tp-link-archer-be550", count: 3 },
  ];

  for (const { slug, count } of galleries) {
    await test.step(`verify gallery: ${slug}`, async () => {
      await page.goto(`./products/${slug}/`);
      const productGallery = page.getByRole("group", { name: /^گالری تصاویر/ }).first();
      const gallery = productGallery.getByRole("group", { name: "انتخاب تصویر محصول", exact: true }).first();
      const thumbnails = gallery.getByRole("button", { name: /^نمایش تصویر شماره/ });

      // Use the accessible button name rather than coupling this test to the
      // thumbnail's nested image markup. The count is the minimum expected.
      await expect.poll(() => thumbnails.count(), { timeout: 15_000 }).toBe(count);
      const thumbnailCount = count;

      for (let index = 0; index < thumbnailCount; index += 1) {
        // The product detail page also exposes a synchronized thumbnail
        // inside the 3D preview region. Both controls share the same label;
        // exercise the first (primary gallery) control deterministically.
        const thumbnail = thumbnails.nth(index);
        await expect(thumbnail, `${slug}: thumbnail ${index + 1} remains available`).toBeVisible();
        await thumbnail.scrollIntoViewIfNeeded();
        await thumbnail.click({ timeout: 15_000 });

        const primaryImage = page.locator("main img").first();
        await expect.poll(async () => primaryImage.evaluate((image) => {
          const element = image as HTMLImageElement;
          return element.complete && element.naturalWidth > 0;
        }), { timeout: 15_000 }).toBe(true);
      }
    });
  }
});

test("expanded smartphone official-source galleries load and disclose pending visual review", async ({ page }) => {
  // Four external manufacturer images may load sequentially in CI; preserve all image assertions.
  test.setTimeout(120_000);
  const phones = [
    { slug: "galaxy-s26", count: 3 },
    { slug: "galaxy-s26-plus", count: 4 },
    { slug: "pixel-11", count: 2 },
    // The source currently provides one unique image; duplicate URLs are intentionally deduplicated.
    { slug: "nothing-phone-3", count: 1 },
  ];

  for (const phone of phones) {
    await test.step(`verify official product photos: ${phone.slug}`, async () => {
      await page.goto(`./products/${phone.slug}/`);
      const productGallery = page.getByRole("group", { name: /^گالری تصاویر/ }).first();
      const thumbnails = productGallery
        .getByRole("group", { name: "انتخاب تصویر محصول", exact: true })
        .getByRole("button", { name: /^نمایش تصویر شماره/ });

      if (phone.count === 1) {
        // A single unique source image is rendered as the primary image without a redundant thumbnail.
        const primaryImage = page.locator("main img").first();
        await expect.poll(() => primaryImage.evaluate((image) => {
          const element = image as HTMLImageElement;
          return element.complete && element.naturalWidth > 0;
        }), { timeout: 15_000 }).toBe(true);
      } else {
        await expect.poll(() => thumbnails.count(), { timeout: 15_000 }).toBe(phone.count);
      }
      for (let index = 0; index < phone.count && phone.count > 1; index += 1) {
        await thumbnails.nth(index).click();
        const primaryImage = page.locator("main img").first();
        await expect.poll(() => primaryImage.evaluate((image) => {
          const element = image as HTMLImageElement;
          return element.complete && element.naturalWidth > 0;
        }), { timeout: 15_000 }).toBe(true);
      }
      await expect(productGallery).toContainText("در انتظار بازبینی نهایی");
    });
  }
});

test("homepage has no critical automated WCAG violations", async ({ page }) => {
  await page.goto("./");

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const criticalViolations = results.violations.filter((violation) => violation.impact === "critical");
  expect(criticalViolations).toEqual([]);
});

test("homepage remains readable at a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("product quick view opens and supports the native dialog close action", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("button", { name: "نمایش سریع" }).first().click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();

  await page.getByRole("button", { name: "نمایش سریع" }).first().click();
  await page.getByRole("button", { name: "بستن نمایش سریع" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("product finder returns locally filtered catalog results", async ({ page }) => {
  await page.goto("./finder/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("انتخاب بعدی شما");
  await page.getByLabel("دسته‌بندی").selectOption("smartphones");
  await expect(page.getByRole("heading", { name: "گزینه‌های منطبق" })).toBeVisible();
  await expect(page.locator("main")).toContainText("محصول");
});

test("device finder exposes new exact phone models without inventing accessory matches", async ({ page }) => {
  await page.goto("./finder/");
  const deviceSelect = page.getByLabel("مدل دقیق دستگاه");
  for (const [id, label] of [
    ["apple-iphone-18-pro", "iPhone 18 Pro"],
    ["samsung-galaxy-s26", "Galaxy S26"],
    ["samsung-galaxy-s26-plus", "Galaxy S26+"],
    ["google-pixel-11", "Pixel 11"],
    ["nothing-phone-3", "Phone (3)"],
  ]) {
    const option = deviceSelect.locator(`option[value="${id}"]`);
    await expect(option).toHaveCount(1);
    await expect(option).toHaveText(label);
  }
  await deviceSelect.selectOption("samsung-galaxy-s26");
  await expect(page.getByRole("heading", { name: "با این ترکیب، محصولی پیدا نشد." })).toBeVisible();
  await expect(page.locator("main")).toContainText("موارد نامشخص یا حدسی نمایش داده نمی‌شوند");
});

test("mobile navigation is available at a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./");
  await expect(page.getByRole("navigation", { name: "ناوبری موبایل" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "ناوبری موبایل" }).getByRole("link", { name: "سبد خرید", exact: true })).toBeVisible();
});

test("product detail image supports an accessible zoom dialog", async ({ page }) => {
  await page.goto("./products/apple-watch-series-12/");
  await page.waitForLoadState("networkidle");
  const zoomButton = page.getByRole("button", { name: /بزرگ‌نمایی تصویر/ }).first();
  await expect(zoomButton).toBeVisible();
  await zoomButton.click({ timeout: 15000 });
  await expect(page.getByRole("dialog", { name: /نمایش بزرگ تصویر/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: /نمایش بزرگ تصویر/ })).not.toBeVisible();
});

test("product detail uses one image-first unified stage and loads generic 3D only on request", async ({ page }) => {
  await page.goto("./products/iphone-18-pro-max/");

  const stage = page.locator('[data-stage-profile="smartphone"]');
  await expect(stage).toBeVisible();
  await expect(stage).toHaveAttribute("data-stage-mode", "images");
  await expect(stage.getByRole("button", { name: "تصاویر محصول" })).toHaveAttribute("aria-pressed", "true");
  await expect(stage.getByRole("button", { name: "مدل مرجع سه‌بعدی" })).toBeVisible();
  await expect(stage).toContainText("مدل مرجع عمومی");
  await expect(page.getByRole("link", { name: "مشاهده منبع اصلی اطلاعات محصول" })).toBeVisible();
  const tech = page.getByRole("region", { name: "جزئیات فنی، دسته‌بندی‌شده." });
  await expect(tech).toBeVisible();
  await expect(tech.locator("details").first()).toBeVisible();
  await expect(stage.locator("canvas")).toHaveCount(0);
  await expect(page.getByText("3D / ASSET STATUS")).toHaveCount(0);
  await expect(page.locator('[aria-label="پیش‌نمایش سه‌بعدی محصول"]')).toHaveCount(0);

  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole("button", { name: "مدل مرجع سه‌بعدی" }).click();
  await expect(stage).toHaveAttribute("data-stage-mode", "3d");
  await expect(stage.locator('[aria-label="کنترل‌های نمایش سه‌بعدی"]')).toBeVisible();

  const fullscreen = stage.getByRole("button", { name: "نمایش تمام‌صفحه سه‌بعدی" });
  await expect(fullscreen).toBeVisible();
  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
});

test("products without an eligible 3D model retain the image gallery without a 3D switch", async ({ page }) => {
  await page.goto("./products/apple-pencil-pro/");

  const stage = page.locator('[data-stage-profile="accessory"]');
  await expect(stage).toBeVisible();
  await expect(stage.getByRole("group", { name: /^گالری تصاویر/ })).toBeVisible();
  await expect(stage.getByRole("button", { name: /سه‌بعدی/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "مشاهده منبع اصلی اطلاعات محصول" })).toBeVisible();
  await expect(stage.locator("canvas")).toHaveCount(0);
});

test("3D selection falls back to the image gallery when WebGL is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "WebGLRenderingContext", { configurable: true, value: undefined });
    Object.defineProperty(window, "WebGL2RenderingContext", { configurable: true, value: undefined });
  });
  await page.goto("./products/iphone-18-pro-max/");

  const stage = page.locator('[data-stage-profile="smartphone"]');
  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole("button", { name: "مدل مرجع سه‌بعدی" }).click();

  await expect(stage).toContainText("نمایش سه‌بعدی در دسترس نیست");
  await expect(stage.getByRole("group", { name: /^گالری تصاویر/ })).toBeVisible();
  await expect(stage.getByRole("button", { name: "تصاویر محصول" })).toBeVisible();
});

test("TECH REVEALED displays recorded specifications and product-level sources", async ({ page }) => {
  await page.goto("./products/iphone-18-pro-max/");

  const tech = page.getByRole("region", { name: "جزئیات فنی، دسته‌بندی‌شده." });
  await expect(tech).toBeVisible();
  await expect(tech.getByRole("heading", { name: "جزئیات فنی، دسته‌بندی‌شده." })).toBeVisible();
  await expect(tech.locator("details").first()).toBeVisible();
  await expect(tech.getByText(/منشأ مستقل هر ردیف مشخصات/)).toBeVisible();
});

test("product stage remains within desktop, tablet and narrow mobile widths", async ({ page }) => {
  for (const width of [1440, 1024, 768, 390, 360]) {
    await test.step(`product detail at ${width}px`, async () => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("./products/iphone-18-pro-max/");
      const stage = page.locator('[data-stage-profile="smartphone"]');
      await expect(stage).toBeVisible();

      const metrics = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        direction: getComputedStyle(document.documentElement).direction,
      }));

      expect(metrics.document).toBeLessThanOrEqual(metrics.viewport + 1);
      expect(metrics.body).toBeLessThanOrEqual(metrics.viewport + 1);
      expect(metrics.direction).toBe("rtl");
      await expect(stage.getByRole("button", { name: "تصاویر محصول" })).toBeVisible();
    });
  }
});

test("product detail stage and technical discovery pass automated WCAG smoke checks", async ({ page }) => {
  await page.goto("./products/iphone-18-pro-max/");

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const criticalViolations = results.violations.filter((violation) => violation.impact === "critical");
  expect(criticalViolations).toEqual([]);
});

test("cart drawer reflects shared cart state and closes with Escape", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("button", { name: "نمایش سریع" }).first().click();
  await page.getByRole("button", { name: "افزودن به سبد نمایشی" }).click();
  await page.getByRole("button", { name: "بستن نمایش سریع" }).click();

  await page.getByRole("button", { name: "بازکردن سبد خرید" }).click();
  const drawer = page.getByRole("dialog", { name: "سبد خرید سریع" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("قیمت معتبر ثبت نشده")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).not.toBeVisible();
});

test("cart clear action asks for confirmation before removing saved items", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("button", { name: "نمایش سریع" }).first().click();
  await page.getByRole("button", { name: "افزودن به سبد نمایشی" }).click();
  await page.getByRole("button", { name: "بستن نمایش سریع" }).click();
  await page.goto("./cart/");

  await expect(page.getByRole("heading", { name: /سبد خرید/ })).toBeVisible();
  await page.getByRole("button", { name: "خالی‌کردن سبد" }).click();
  const confirmation = page.getByRole("group", { name: "سبد خرید خالی شود؟" });
  await expect(confirmation).toBeVisible();
  await page.getByRole("button", { name: "انصراف" }).click();
  await expect(page.getByText("قیمت معتبر ثبت نشده").first()).toBeVisible();

  await page.getByRole("button", { name: "خالی‌کردن سبد" }).click();
  await page.getByRole("button", { name: "بله، سبد را خالی کن" }).click();
  await expect(page.getByText("سبد شما خالی است.")).toBeVisible();
});

test("Header Studio route presents the existing authentication gate", async ({ page }) => {
  await page.goto("./admin/header/");
  await expect(page.getByRole("heading", { name: "ورود مدیر الزامی است." })).toBeVisible();
  await expect(page.getByRole("link", { name: "ورود به حساب ↗", exact: true })).toHaveAttribute(
    "href",
    "/Test/account/login/?next=%2Fadmin%2Fheader",
  );
});

test("admin preview exposes read-only catalog sections", async ({ page }) => {
  await page.goto("./admin/");
  await expect(page.getByRole("heading", { name: "پیش‌نمایش مدیریت NOVA" })).toBeVisible();
  await page.getByRole("tab", { name: "محصولات" }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("tab", { name: "دسته‌بندی‌ها" }).click();
  await expect(page.getByText("محصول در کاتالوگ محلی").first()).toBeVisible();
});

test("admin catalog search normalizes Persian and Arabic characters", async ({ page }) => {
  await page.goto("./admin/");
  await page.getByRole("tab", { name: "محصولات" }).click();

  const search = page.getByLabel("جست‌وجوی کاتالوگ");
  await search.fill("٧٥");
  await expect(page.getByRole("link", {
    name: "Anker Nano Car Charger 75W with Retractable USB-C Cable (A2738)",
  })).toBeVisible();

  await search.fill("لوازم جانبى");
  await expect(page.getByRole("link", {
    name: "Anker Nano Car Charger 75W with Retractable USB-C Cable (A2738)",
  })).toBeVisible();
});

test("address book allows a local default address and persists it", async ({ page }) => {
  await page.goto("./addresses/");
  await page.getByLabel("عنوان نشانی").fill("خانه نمایشی");
  await page.getByLabel("نام گیرنده").fill("کاربر آزمایشی");
  await page.getByLabel("شهر").fill("پاریس");
  await page.getByLabel("نشانی کامل").fill("نشانی نمایشی برای تست رابط کاربری");
  await page.getByLabel("کد پستی").fill("75001");
  await page.getByRole("checkbox", { name: "انتخاب این نشانی به‌عنوان پیش‌فرض" }).check();
  await page.getByRole("button", { name: "افزودن نشانی" }).click();
  await expect(page.getByText("نشانی پیش‌فرض")).toBeVisible();
  await page.reload();
  await expect(page.getByText("نشانی پیش‌فرض")).toBeVisible();
});

test("recent search terms persist in this browser and can be cleared", async ({ page }) => {
  await page.goto("./search/");
  await page.getByRole("combobox", { name: "جست‌وجوی محصولات" }).fill("NOVA_TEST_HISTORY");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "NOVA_TEST_HISTORY" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "NOVA_TEST_HISTORY" })).toBeVisible();
  await page.getByRole("button", { name: "پاک‌کردن تاریخچه" }).click();
  await expect(page.getByRole("button", { name: "NOVA_TEST_HISTORY" })).not.toBeVisible();
});

test("comparison tray shows selected products and supports quick removal", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("button", { name: "نمایش سریع" }).first().click();
  await page.getByRole("button", { name: "افزودن به مقایسه" }).click();
  await page.getByRole("button", { name: "بستن نمایش سریع" }).click();

  const trigger = page.getByRole("button", { name: /مشاهده مقایسه/ });
  await expect(trigger).toBeVisible();
  await trigger.click();
  const tray = page.getByRole("dialog", { name: "مقایسه محصولات" });
  await expect(tray).toBeVisible();
  await expect(tray.getByRole("link").first()).toBeVisible();
  await tray.getByRole("button", { name: /^حذف / }).click();
  await expect(tray.getByText("فهرست مقایسه خالی شد.")).toBeVisible();
});


test("motion system renders page transitions and the global scroll indicator", async ({ page }) => {
  await page.goto("./");

  await expect(page.getByTestId("nova-page-transition")).toBeVisible();
  await expect(page.getByTestId("nova-scroll-progress")).toBeAttached();

  await page.getByRole("link", { name: /مشاهده کل کاتالوگ/ }).click();
  await expect(page.getByTestId("nova-page-transition")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("محصولات");
});

test("reduced-motion preference keeps content available without the scroll animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("nova-scroll-progress")).toHaveCount(0);
});


test("cinematic intro can be skipped without blocking storefront navigation", async ({ page }) => {
  // Make the optional intro deterministic even if the browser context is reused.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    window.sessionStorage.removeItem("nova-cinematic-intro-seen-v1");
  });
  // The intro is independent of remote product imagery; wait only for the app shell.
  await page.goto("./", { waitUntil: "domcontentloaded" });

  const intro = page.getByRole("region", { name: "معرفی NOVA" });
  await expect(intro).toBeVisible({ timeout: 10_000 });
  const skipButton = intro.getByRole("button", { name: /رد شدن/ });
  await skipButton.focus();
  await expect(skipButton).toBeFocused();
  await skipButton.click();
  await expect(intro).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});


test("brand products disclose category-level 3D references and load them only on request", async ({ page }) => {
  await page.goto("./products/apple-watch-series-12/");

  const stage = page.locator('[data-stage-profile="wearable"]');
  await expect(stage).toContainText("مدل مرجع عمومی");
  await expect(stage).toContainText("هندسه و جزئیات اختصاصی این محصول را بازسازی نمی‌کند");
  await expect(stage.locator("canvas")).toHaveCount(0);

  await stage.scrollIntoViewIfNeeded();
  await stage.getByRole("button", { name: "مدل مرجع سه‌بعدی" }).click();
  await expect(stage).toHaveAttribute("data-stage-mode", "3d");
  await expect(stage.locator('[aria-label="کنترل‌های نمایش سه‌بعدی"]')).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole("button", { name: "بازنشانی زاویه نمایش" })).toBeVisible();
  await expect(page.getByRole("button", { name: /چرخش خودکار/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "نمای انفجاری" })).toHaveCount(0);
});


test("generic reference models are not published as retail product listings", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("searchbox", { name: "جست‌وجو" }).fill("reference-power-bank");
  await expect(page.getByRole("heading", { name: "محصولی پیدا نشد." })).toBeVisible();
});

test("catalog cards identify products with an interactive 3D model", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("searchbox", { name: "جست‌وجو" }).fill("Apple Watch Series 12");

  await expect(page.getByText("مدل سه‌بعدی مفهومی").first()).toBeVisible();
});


test("cart quantity controls respect safe bounds and show a per-line total only for valid prices", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("button", { name: "نمایش سریع" }).first().click();
  await page.getByRole("button", { name: "افزودن به سبد نمایشی" }).click();
  await page.getByRole("button", { name: "بستن نمایش سریع" }).click();
  await page.goto("./cart/");

  const item = page.locator("article").filter({ hasText: /قیمت معتبر ثبت نشده/ }).first();
  await expect(item.getByRole("button", { name: /کاهش تعداد/ })).toBeDisabled();
  await expect(item.getByRole("button", { name: /افزایش تعداد/ })).toBeEnabled();
  await expect(item).toContainText("جمع این قلم نامشخص");
  await item.getByRole("button", { name: /افزایش تعداد/ }).click();
  await expect(item.locator("output")).toHaveText("۲");
});

test("favorites list can be cleared only after an explicit confirmation", async ({ page }) => {
  await page.goto("./products/");
  await page.getByRole("button", { name: "نمایش سریع" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: /علاقه‌مندی/ }).click();
  await page.getByRole("button", { name: "بستن نمایش سریع" }).click();
  await page.goto("./favorites/");

  await expect(page.getByRole("status")).toContainText("محصول در فهرست شما ذخیره شده است");
  await page.getByRole("button", { name: "پاک‌کردن فهرست" }).click();
  const confirmation = page.getByRole("group", { name: "تأیید پاک‌کردن علاقه‌مندی‌ها" });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "انصراف" }).click();
  await expect(page.getByRole("heading", { name: "هنوز محصولی ذخیره نکرده‌اید." })).toHaveCount(0);

  await page.getByRole("button", { name: "پاک‌کردن فهرست" }).click();
  await page.getByRole("button", { name: "بله، پاک کن" }).click();
  await expect(page.getByRole("heading", { name: "هنوز محصولی ذخیره نکرده‌اید." })).toBeVisible();
});


test("device product detail shows only evidence-backed exact-model accessory recommendations", async ({ page }) => {
  await page.goto("./products/oneplus-pad-3/");

  const compatibleAccessories = page.getByRole("region", {
    name: "لوازم جانبی تأییدشده برای OnePlus Pad 3",
  });
  await expect(compatibleAccessories).toBeVisible();
  await expect(compatibleAccessories.getByRole("link", { name: /OnePlus Pad 3 Smart Keyboard/ })).toBeVisible();
  await expect(compatibleAccessories.getByRole("link", { name: "منبع رسمی تأیید سازگاری ↗" })).toHaveAttribute(
    "href",
    "https://www.oneplus.com/cy_tr/product/oneplus-pad-3-smart-keyboard",
  );
});

test("accessory product detail lists exact compatible device models with manufacturer evidence", async ({ page }) => {
  await page.goto("./products/apple-pencil-pro/");

  const compatibleDevices = page.getByRole("region", { name: "دستگاه‌های سازگار تأییدشده" });
  await expect(compatibleDevices).toBeVisible();
  await expect(compatibleDevices).toContainText("Apple iPad Pro 11-inch (M5)");
  await expect(compatibleDevices).toContainText("Apple iPad Pro 13-inch (M5)");
  await expect(compatibleDevices.getByRole("link", { name: "مشاهده مدرک سازگاری ↗" }).first()).toHaveAttribute(
    "href",
    "https://support.apple.com/en-us/108937",
  );
});


test("Persian and Arabic-script digits are normalized in the exact product finder", async ({ page }) => {
  await page.goto("./finder/");

  await page.getByLabel("جست‌وجوی دقیق‌تر").fill("٦٥");
  await expect(page.getByRole("heading", {
    name: "UGREEN Nexode 65W 3-Port GaN Charger",
  })).toBeVisible();
});

test("search suggestions do not preselect or skip the first result", async ({ page }) => {
  await page.goto("./search/");

  const input = page.getByRole("combobox", { name: "جست‌وجوی محصولات" });
  await input.fill("iPhone 18 Pro");

  const firstOption = page.getByRole("option").first();
  await expect(firstOption).toBeVisible();
  await expect(firstOption).toHaveAttribute("aria-selected", "false");

  await input.press("ArrowDown");
  await expect(firstOption).toHaveAttribute("aria-selected", "true");
  await expect(input).toHaveAttribute("aria-activedescendant", await firstOption.getAttribute("id") ?? "");
});

test("every published accessory brand has a static brand archive", async ({ page }) => {
  const brands = [
    { slug: "anker", name: "Anker", product: "Anker Prime" },
    { slug: "ugreen", name: "UGREEN", product: "UGREEN Nexode" },
    { slug: "spigen", name: "Spigen", product: "Spigen" },
    { slug: "belkin", name: "Belkin", product: "Belkin" },
  ];

  for (const brand of brands) {
    await page.goto(`./brands/${brand.slug}/`);
    await expect(page.getByRole("heading", { level: 1, name: brand.name })).toBeVisible();
    await expect(page.locator("main")).toContainText(brand.product);
  }
});


test("the shared layout renders one global header and footer on every sampled route", async ({ page }) => {
  const routes = [
    "./",
    "./products/",
    "./search/",
    "./brands/",
    "./finder/",
    "./cart/",
    "./compare/",
    "./favorites/",
    "./brands/ugreen/",
    "./categories/accessories/",
    "./products/apple-watch-series-12/",
    "./about/",
  ];

  for (const route of routes) {
    await page.goto(route);
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
    await expect(page.locator("main header, main footer")).toHaveCount(0);
  }
});

test("sitemap includes every published accessory brand archive", async ({ page }) => {
  const response = await page.goto("./sitemap.xml");
  expect(response?.ok()).toBe(true);
  const sitemap = await page.locator("body").innerText();

  for (const slug of ["anker", "ugreen", "spigen", "belkin"]) {
    expect(sitemap).toContain(`/brands/${slug}/`);
  }
});


test("the brand directory lists all published brands and links to their archives", async ({ page }) => {
  await page.goto("./brands/");

  await expect(page.getByRole("heading", { level: 1, name: /برندهای NOVA/ })).toBeVisible();
  for (const brand of ["Anker", "UGREEN", "Spigen", "Belkin"]) {
    await expect(page.getByRole("link", { name: new RegExp(brand) })).toBeVisible();
  }
});


test("bundled Vazirmatn font loads from the local static asset", async ({ page }) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    await document.fonts.load('400 16px "Vazirmatn"');
    return {
      available: document.fonts.check('400 16px "Vazirmatn"'),
      face: [...document.fonts].find((font) => font.family.replaceAll('"', "") === "Vazirmatn")?.status ?? null,
    };
  });
  expect(result.available).toBe(true);
  expect(result.face).toBe("loaded");
});

test("Phase 1 shell stays within the viewport at desktop, tablet and narrow mobile widths", async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem("nova-cinematic-intro-seen-v1", "1");
  });

  for (const width of [1440, 1024, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./");

    const metrics = await page.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      headerWidth: document.querySelector("header")?.getBoundingClientRect().width ?? 0,
    }));

    expect(metrics.documentWidth, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.headerWidth, `header exceeds viewport at ${width}px`).toBeLessThanOrEqual(metrics.viewportWidth + 1);

    if (width > 760) {
      await expect(page.getByRole("navigation", { name: "ناوبری اصلی" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "ناوبری موبایل" })).toBeHidden();
    } else {
      await expect(page.getByRole("navigation", { name: "ناوبری موبایل" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "ناوبری اصلی" })).toBeHidden();
    }

    const visibleHeaderTargets = await page.locator("header a, header button").evaluateAll((elements) =>
      elements
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => {
          const bounds = element.getBoundingClientRect();
          return { width: bounds.width, height: bounds.height };
        }),
    );
    expect(visibleHeaderTargets.length).toBeGreaterThan(0);
    expect(
      Math.min(...visibleHeaderTargets.map((target) => Math.min(target.width, target.height))),
      `header touch target below 44px at ${width}px`,
    ).toBeGreaterThanOrEqual(44);

    if (width <= 760) {
      const mobileTargets = await page.getByRole("navigation", { name: "ناوبری موبایل" }).getByRole("link").evaluateAll((elements) =>
        elements.map((element) => {
          const bounds = element.getBoundingClientRect();
          return { width: bounds.width, height: bounds.height };
        }),
      );
      expect(Math.min(...mobileTargets.map((target) => Math.min(target.width, target.height)))).toBeGreaterThanOrEqual(44);
    }

    const footer = page.getByRole("contentinfo");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeVisible();
    const footerWidth = await footer.evaluate((element) => element.getBoundingClientRect().width);
    expect(footerWidth, `footer exceeds viewport at ${width}px`).toBeLessThanOrEqual(width + 1);
  }
});
