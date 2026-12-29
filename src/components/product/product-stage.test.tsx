"use client";

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { products } from "@/data/products";
import type { Product } from "@/types/product";
import { ProductStage, getProductStageProfile } from "./product-stage";

vi.mock("next/dynamic", () => ({
  default: () => function LazyViewerStub() {
    return <div data-testid="lazy-product-viewer">3D viewer mounted</div>;
  },
}));

vi.mock("./product-media-gallery", () => ({
  ProductMediaGallery: ({ product }: { product: Product }) => (
    <div data-testid="product-gallery">{product.name}</div>
  ),
}));

const baseProduct = products.find((item) => item.category === "smartphones");
if (!baseProduct) throw new Error("Missing smartphone test fixture.");

const withModel = (accuracy?: "exact" | "illustrative"): Product => ({
  ...baseProduct,
  model3d: {
    url: "/models/products/generic/phone.glb",
    sourceUrl: "https://example.test/phone-model",
    license: "CC0",
    accuracy,
  },
});

describe("ProductStage", () => {
  it("starts in image mode and does not mount the 3D viewer before user entry", () => {
    render(<ProductStage product={withModel("exact")} />);

    expect(screen.getByTestId("product-gallery")).toBeInTheDocument();
    expect(screen.queryByTestId("lazy-product-viewer")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تصاویر محصول" })).toHaveAttribute("aria-pressed", "true");
  });

  it("mounts the 3D viewer only after the user selects the 3D mode", () => {
    render(<ProductStage product={withModel("exact")} />);

    fireEvent.click(screen.getByRole("button", { name: "نمایش سه‌بعدی" }));

    expect(screen.getByTestId("lazy-product-viewer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "نمایش سه‌بعدی" })).toHaveAttribute("aria-pressed", "true");
  });

  it("does not offer 3D for products without a model", () => {
    render(<ProductStage product={{ ...baseProduct, model3d: null }} />);

    expect(screen.queryByRole("button", { name: /سه‌بعدی/ })).not.toBeInTheDocument();
    expect(screen.getByTestId("product-gallery")).toBeInTheDocument();
    expect(screen.getByText(/مدل سه‌بعدی با منبع و مجوز ثبت‌شده در دسترس نیست/)).toBeInTheDocument();
  });

  it("does not offer 3D when the model URL, source or license is incomplete", () => {
    render(
      <ProductStage
        product={{
          ...baseProduct,
          model3d: {
            url: "/models/incomplete.glb",
            sourceUrl: "",
            license: "unknown",
          },
        }}
      />,
    );

    expect(screen.queryByRole("button", { name: /سه‌بعدی/ })).not.toBeInTheDocument();
  });

  it("discloses that illustrative models are category references, not exact product geometry", () => {
    render(<ProductStage product={withModel("illustrative")} />);

    expect(screen.getByText(/مدل مرجع عمومی/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "مدل مرجع سه‌بعدی" })).toBeInTheDocument();
  });

  it("keeps the recorded 3D source and license accessible", () => {
    render(<ProductStage product={withModel("exact")} />);

    const provenance = screen.getByText("مشاهده منبع و مجوز مدل سه‌بعدی");
    expect(provenance.closest("details")).not.toBeNull();
    fireEvent.click(provenance);
    expect(screen.getByRole("link", { name: /example.test/ })).toHaveAttribute(
      "href",
      "https://example.test/phone-model",
    );
    expect(screen.getByText("CC0")).toBeInTheDocument();
  });

  it("labels generic models as references even when accuracy metadata is absent", () => {
    render(
      <ProductStage
        product={{
          ...withModel(),
          brand: "Generic",
          imageKind: "generic-cc0",
        }}
      />,
    );

    expect(screen.getByRole("button", { name: "مدل مرجع سه‌بعدی" })).toBeInTheDocument();
    expect(screen.getByText(/مدل مرجع عمومی/)).toBeInTheDocument();
  });

  it("uses a product-category presentation profile without changing product data", () => {
    expect(getProductStageProfile("smartphones")).toBe("smartphone");
    expect(getProductStageProfile("smartwatches")).toBe("wearable");
    expect(getProductStageProfile("tablets")).toBe("tablet");
    expect(getProductStageProfile("audio")).toBe("audio");
    expect(getProductStageProfile("accessories")).toBe("accessory");
    expect(getProductStageProfile("cameras")).toBe("general");
  });
});
