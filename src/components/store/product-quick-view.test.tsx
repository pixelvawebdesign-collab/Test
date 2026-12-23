import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { products } from "@/data/products";
import { StoreProvider } from "./store-provider";
import { ProductQuickView } from "./product-quick-view";

function getProduct(id: string) {
  const product = products.find((item) => item.id === id);
  if (!product) throw new Error(`Missing product fixture: ${id}`);
  return product;
}

function renderQuickView(productId: string) {
  const product = getProduct(productId);
  return {
    product,
    ...render(
      <StoreProvider>
        <ProductQuickView product={product} />
      </StoreProvider>,
    ),
  };
}

describe("ProductQuickView evidence-backed compatibility", () => {
  it("links a device's compatible accessory and manufacturer evidence", async () => {
    const user = userEvent.setup();
    const device = getProduct("oneplus-pad-3");
    const accessory = getProduct("oneplus-pad-3-keyboard");
    renderQuickView(device.id);

    await user.click(screen.getByRole("button", { name: "نمایش سریع" }));
    const dialog = screen.getByRole("dialog", { name: device.name });
    const compatibility = within(dialog).getByRole("region", { name: "سازگاری مستند محصول" });

    expect(within(compatibility).getByRole("link", { name: accessory.name })).toHaveAttribute(
      "href",
      `/products/${accessory.slug}`,
    );
    expect(within(compatibility).getByRole("link", { name: "مشاهده مدرک سازگاری ↗" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^https:\/\//),
    );
    expect(compatibility).toContainElement(
      within(compatibility).getByText("لوازم ورودی اختصاصی"),
    );
  });

  it("shows exact compatible device models and their evidence on an accessory quick view", async () => {
    const user = userEvent.setup();
    const accessory = getProduct("apple-pencil-pro");
    renderQuickView(accessory.id);

    await user.click(screen.getByRole("button", { name: "نمایش سریع" }));
    const dialog = screen.getByRole("dialog", { name: accessory.name });
    const compatibility = within(dialog).getByRole("region", { name: "سازگاری مستند محصول" });

    expect(compatibility).toHaveTextContent("Apple iPad Pro 11-inch (M5)");
    expect(compatibility).toHaveTextContent("Apple iPad Pro 13-inch (M5)");
    expect(within(compatibility).getAllByRole("link", { name: "مشاهده مدرک سازگاری ↗" })).toHaveLength(2);
    expect(within(compatibility).getAllByRole("link", { name: "مشاهده مدرک سازگاری ↗" })[0]).toHaveAttribute(
      "href",
      "https://support.apple.com/en-us/108937",
    );
  });

  it("does not render a compatibility section when no verified relation exists", async () => {
    const user = userEvent.setup();
    const product = getProduct("apple-iphone-18-pro");
    renderQuickView(product.id);

    await user.click(screen.getByRole("button", { name: "نمایش سریع" }));

    expect(screen.queryByRole("region", { name: "سازگاری مستند محصول" })).not.toBeInTheDocument();
  });
});
