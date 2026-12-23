import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { StoreProvider } from "@/components/store/store-provider";
import { StoreMobileNavigation } from "./store-mobile-navigation";

vi.mock("next/navigation", () => ({
  usePathname: () => "/products",
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("StoreMobileNavigation", () => {
  it("renders the compact mobile destinations and active page state", () => {
    render(
      <StoreProvider>
        <StoreMobileNavigation />
      </StoreProvider>,
    );

    expect(screen.getByRole("navigation", { name: "ناوبری موبایل" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "محصولات" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "جست‌وجو" })).toHaveAttribute("href", "/search");
    expect(screen.getByRole("link", { name: "سبد خرید" })).toHaveAttribute("href", "/cart");
    expect(screen.getByRole("link", { name: "مقایسه" })).toHaveAttribute("href", "/compare");
  });
});
