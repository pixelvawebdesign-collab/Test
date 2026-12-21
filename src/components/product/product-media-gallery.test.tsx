import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProductMediaGallery } from "./product-media-gallery";

const product = {
  id: "generic-reference-power-bank",
  slug: "reference-power-bank",
  brand: "Generic",
  model: "Generic Power Bank",
  name: "Power Bank — نمونه عمومی",
  category: "accessories",
  summary: "نمونه‌ی مرجع عمومی.",
  colors: [],
  variants: [],
  specifications: [],
  price: "notPriced",
  availability: "unknown",
  image: "/images/products/oneplus-power-bank.png",
  gallery: [
    "/images/products/oneplus-power-bank.png",
    "/images/products/oneplus-power-bank-side.png",
    "/images/products/oneplus-power-bank-back.png",
  ],
  model3d: null,
  imageKind: "generic-cc0",
  source: {
    label: "Mint — Power Bank CC0 3D model",
    url: "https://mint.gg/example",
    checkedAt: "2026-12-18",
  },
  imageSource: {
    label: "Mint — Power Bank 3D-rendered product media",
    url: "https://mint.gg/example",
    license: "CC0 1.0 Universal",
    dimensions: "1200 × 1200 px PNG",
  },
} as never;

describe("ProductMediaGallery", () => {
  it("navigates thumbnails with ArrowRight and ArrowLeft", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    const thumbnails = screen.getAllByRole("button", {
      name: /نمایش تصویر شماره/,
    });
    expect(thumbnails).toHaveLength(3);
    expect(thumbnails[0]).toHaveAttribute("aria-pressed", "true");

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 3" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("jumps to first thumbnail with Home and last with End", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    await user.keyboard("{End}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 3" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.keyboard("{Home}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("wraps from last to first on ArrowRight and first to last on ArrowLeft", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    await user.keyboard("{End}");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 3" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("focuses the zoom close button when the zoom dialog opens", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    const zoomButton = screen.getByRole("button", {
      name: /بزرگ‌نمایی تصویر/,
    });
    await user.click(zoomButton);

    const dialog = screen.getByRole("dialog", {
      name: /نمایش بزرگ تصویر/,
    });
    expect(dialog).toBeVisible();
    expect(document.activeElement).toHaveAttribute("aria-label", "بستن بزرگ‌نمایی");
  });

  it("restores focus to the zoom trigger when the dialog closes", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    const zoomButton = screen.getByRole("button", {
      name: /بزرگ‌نمایی تصویر/,
    });
    await user.click(zoomButton);

    const closeButton = screen.getByRole("button", {
      name: "بستن بزرگ‌نمایی",
    });
    await user.click(closeButton);

    expect(document.activeElement).toBe(zoomButton);
  });
});
