import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { products } from "@/data/products";
import { ProductMediaGallery } from "./product-media-gallery";

const product = products.find((item) => item.id === "apple-watch-series-12");

if (!product) {
  throw new Error("Expected source-backed Apple Watch Series 12 product fixture.");
}

describe("ProductMediaGallery", () => {
  it("does not display unverified candidate images as product photography", () => {
    const unverified = products.find((item) => item.id === "xiaomi-pad-8");
    if (!unverified) throw new Error("Missing Xiaomi Pad 8 product fixture.");

    render(<ProductMediaGallery product={unverified} />);

    expect(screen.queryByRole("button", { name: /نمایش تصویر شماره/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /بزرگ‌نمایی تصویر/ })).not.toBeInTheDocument();
    expect(screen.getByText("عکس دقیق این مدل هنوز تأیید نشده است")).toBeInTheDocument();
  });

  it("shows manufacturer-linked unverified photos with an explicit pending-review label", () => {
    const candidate = products.find((item) => item.id === "ugreen-nexode-65w-3-port-charger");
    if (!candidate) throw new Error("Missing UGREEN Nexode 65W product fixture.");

    render(<ProductMediaGallery product={candidate} />);

    expect(screen.getAllByRole("button", { name: /نمایش تصویر شماره/ })).toHaveLength(3);
    expect(screen.getByRole("img", { name: /front product view/ })).toBeInTheDocument();
    expect(screen.getByText("تصویر منبع سازنده — در انتظار بازبینی نهایی")).toBeInTheDocument();
  });

  it("navigates thumbnails with ArrowRight and ArrowLeft", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    const thumbnails = screen.getAllByRole("button", {
      name: /نمایش تصویر شماره/,
    });
    expect(thumbnails).toHaveLength(5);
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
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 5" })).toHaveAttribute(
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
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 5" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });


  it("resets the selected image when the same gallery component receives another product", async () => {
    const user = userEvent.setup();
    const firstImage = product.imageMetadata?.[0];
    if (!firstImage) throw new Error("Missing first image fixture.");

    const nextProduct = {
      ...product,
      id: "gallery-product-switch-fixture",
      name: "Gallery Switch Fixture",
      imageMetadata: [{ ...firstImage, url: "/images/gallery-switch-fixture.png", alt: "Gallery switch fixture image" }],
      gallery: ["/images/gallery-switch-fixture.png"],
    };

    const { rerender } = render(<ProductMediaGallery product={product} />);
    await user.keyboard("{End}");
    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 5" })).toHaveAttribute("aria-pressed", "true");

    rerender(<ProductMediaGallery product={nextProduct} />);

    expect(screen.queryByRole("button", { name: /نمایش تصویر شماره/ })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Gallery switch fixture image" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /بزرگ‌نمایی تصویر Gallery Switch Fixture/ })).toBeInTheDocument();
  });

  it("does not enter a loading state when the already-active thumbnail is clicked", async () => {
    const user = userEvent.setup();
    const { container } = render(<ProductMediaGallery product={product} />);

    await user.click(screen.getByRole("button", { name: "نمایش تصویر شماره 1" }));

    expect(container.querySelector('[class*="loadingOverlay"]')).not.toBeInTheDocument();
  });

  it("does not use global arrow keys while the user is typing in an input", async () => {
    const user = userEvent.setup();
    render(
      <>
        <input aria-label="Search field" />
        <ProductMediaGallery product={product} />
      </>,
    );

    await user.click(screen.getByRole("textbox", { name: "Search field" }));
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 1" })).toHaveAttribute("aria-pressed", "true");
  });

  it("uses a single roving tab stop and moves focus with thumbnail arrow keys", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    const first = screen.getByRole("button", { name: "نمایش تصویر شماره 1" });
    const second = screen.getByRole("button", { name: "نمایش تصویر شماره 2" });
    expect(first).toHaveAttribute("tabindex", "0");
    expect(second).toHaveAttribute("tabindex", "-1");

    await user.click(first);
    await user.keyboard("{ArrowRight}");

    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("aria-pressed", "true");
    expect(second).toHaveAttribute("tabindex", "0");
  });

  it("does not change the selected image while the zoom dialog is open", async () => {
    const user = userEvent.setup();
    render(<ProductMediaGallery product={product} />);

    await user.click(screen.getByRole("button", { name: /بزرگ‌نمایی تصویر/ }));
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("button", { name: "نمایش تصویر شماره 1" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("dialog", { name: /نمایش بزرگ تصویر/ })).toBeVisible();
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
