import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StoreFooter } from "./store-footer";

describe("StoreFooter", () => {
  it("renders a shared footer with real storefront destinations", () => {
    render(<StoreFooter />);

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "NOVA، صفحه اصلی" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("navigation", { name: "کشف محصولات" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "راهنمای سازگاری" })).toHaveAttribute("href", "/finder");
    expect(screen.getByRole("link", { name: "اطلاعات ارسال" })).toHaveAttribute("href", "/shipping");
    expect(screen.getByRole("link", { name: "بازگشت به بالا" })).toHaveAttribute("href", "#top");
  });
});
