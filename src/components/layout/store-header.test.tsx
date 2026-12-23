import { fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { StoreProvider, useStore } from "@/components/store/store-provider";
import { StoreHeader } from "./store-header";

vi.mock("next/navigation", () => ({
  usePathname: () => "/products",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

function AddDemoCartItem() {
  const { addToCart } = useStore();

  return (
    <button type="button" onClick={() => addToCart({ productId: "demo-product", quantity: 2 })}>
      افزودن کالای آزمایشی
    </button>
  );
}

describe("StoreHeader", () => {
  it("renders the shared accessible navigation and active catalog state", () => {
    render(
      <StoreProvider>
        <StoreHeader />
      </StoreProvider>,
    );

    expect(screen.getByRole("navigation", { name: "ناوبری اصلی" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "فروشگاه" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "یافتن لوازم سازگار" })).toHaveAttribute("href", "/finder");
    expect(screen.getByRole("link", { name: "جست‌وجوی محصولات" })).toHaveAttribute("href", "/search");
  });

  it("reflects browser-local cart quantity without claiming a server cart", () => {
    render(
      <StoreProvider>
        <StoreHeader />
        <AddDemoCartItem />
      </StoreProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "افزودن کالای آزمایشی" }));

    expect(screen.getByRole("link", { name: "سبد خرید، 2 کالا" })).toBeInTheDocument();
  });
});
