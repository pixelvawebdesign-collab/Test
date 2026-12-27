import { fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { StoreProvider, useStore } from "@/components/store/store-provider";
import { AuthProvider } from "@/components/account/auth-provider";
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
  it("renders the shared accessible navigation and active catalog state", async () => {
    render(
      <AuthProvider>
        <StoreProvider>
          <StoreHeader />
        </StoreProvider>
      </AuthProvider>,
    );

    expect(screen.getByRole("navigation", { name: "ناوبری اصلی" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "فروشگاه" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "راهنمای سازگاری" })).toHaveAttribute("href", "/finder");
    expect(screen.getByRole("link", { name: "جست‌وجو در NOVA" })).toHaveAttribute("href", "/search");
    const accountLink = await screen.findByRole("link", { name: "ورود به حساب کاربری" });
    expect(accountLink).toHaveAttribute("href", "/account/login?next=%2Fproducts");
  });

  it("opens the category menu and closes it with Escape", () => {
    render(
      <AuthProvider>
        <StoreProvider>
          <StoreHeader />
        </StoreProvider>
      </AuthProvider>,
    );

    const trigger = screen.getByRole("button", { name: /دسته‌بندی‌ها/ });
    const panel = document.getElementById("nova-global-menu") as HTMLElement;

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(panel).not.toBeVisible();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(panel).toBeVisible();
    expect(screen.getByRole("link", { name: /لوازم جانبی موبایل/ })).toHaveAttribute("href", "/categories/accessories");
    expect(screen.getByRole("link", { name: /راهنمای سازگاری دستگاه/ })).toHaveAttribute("href", "/finder");
    expect(panel.querySelector("a")).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(panel).not.toBeVisible();
    expect(trigger).toHaveFocus();
  });

  it("reflects browser-local cart quantity without claiming a server cart", () => {
    render(
      <AuthProvider>
        <StoreProvider>
          <StoreHeader />
          <AddDemoCartItem />
        </StoreProvider>
      </AuthProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "افزودن کالای آزمایشی" }));

    expect(screen.getByRole("link", { name: "سبد خرید، 2 کالا" })).toBeInTheDocument();
  });
});
