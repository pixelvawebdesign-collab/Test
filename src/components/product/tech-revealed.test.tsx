import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { products } from "@/data/products";
import type { Product } from "@/types/product";
import { TechRevealed } from "./tech-revealed";

const sourceProductCandidate = products.find((item) => item.category === "smartphones");
if (!sourceProductCandidate) throw new Error("Missing smartphone test fixture.");
const sourceProduct: Product = sourceProductCandidate;

function createProduct(overrides: Partial<Product> = {}): Product {
  return {
    ...sourceProduct,
    specifications: [
      { label: "نمایشگر", value: "6.7 اینچ OLED" },
      { label: "تراشه", value: "مقدار ثبت‌شده" },
      { label: "جزئیات ناشناخته", value: "متن اصلی بدون تغییر" },
    ],
    specificationSources: [
      "https://manufacturer.example/device",
      "https://manufacturer.example/device",
      "https://support.example/device",
    ],
    source: {
      ...sourceProduct.source,
      url: "https://manufacturer.example/device",
    },
    research: undefined,
    ...overrides,
  };
}

describe("TechRevealed", () => {
  it("groups actual specification rows and preserves their exact labels and values", () => {
    const { container } = render(<TechRevealed product={createProduct()} />);

    expect(screen.getByRole("heading", { name: "جزئیات فنی، دسته‌بندی‌شده." })).toBeInTheDocument();
    expect(screen.getAllByText("نمایشگر")).toHaveLength(2);
    expect(container.querySelector("dd")?.textContent?.replace(/\\s+/g, " ").trim()).toBe("6.7 اینچ OLED");
    expect(screen.getByText("تراشه")).toBeInTheDocument();
    expect(screen.getByText("مقدار ثبت‌شده")).toBeInTheDocument();
    expect(screen.getByText("جزئیات ناشناخته")).toBeInTheDocument();
    expect(screen.getByText("متن اصلی بدون تغییر")).toBeInTheDocument();
  });

  it("renders unknown specification labels in the catch-all group without inventing rows", () => {
    render(<TechRevealed product={createProduct({ specifications: [
      { label: "فیلد سفارشی", value: "مقدار سفارشی" },
    ] })} />);

    expect(screen.getByText("سایر اطلاعات ثبت‌شده")).toBeInTheDocument();
    expect(screen.getByText("فیلد سفارشی")).toBeInTheDocument();
    expect(screen.queryByText("ظرفیت باتری")).not.toBeInTheDocument();
  });

  it("omits the section when no specification data exists", () => {
    const { container } = render(<TechRevealed product={createProduct({ specifications: [] })} />);
    expect(container.firstChild).toBeNull();
  });

  it("shows unique product-level source URLs and does not claim per-row attribution", () => {
    render(<TechRevealed product={createProduct()} />);

    expect(screen.queryByRole("link", { name: /manufacturer.example/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /support.example/ })).toHaveAttribute(
      "href",
      "https://support.example/device",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText(/منشأ مستقل هر ردیف مشخصات/)).toBeInTheDocument();
  });

  it("uses native summary disclosures for keyboard-accessible specification groups", () => {
    const { container } = render(<TechRevealed product={createProduct()} />);
    const summary = container.querySelector("details > summary");

    expect(summary).not.toBeNull();
    expect(summary?.textContent).toContain("نمایشگر");
    expect(summary?.parentElement?.tagName).toBe("DETAILS");
  });
});
