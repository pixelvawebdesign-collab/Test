import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, beforeEach } from "vitest";
import { parseCartSnapshot, StoreProvider, useStore } from "./store-provider";

function StoreHarness() {
  const store = useStore();

  return (
    <section>
      <output data-testid="cart">{JSON.stringify(store.cart)}</output>
      <output data-testid="compare">{JSON.stringify(store.compareIds)}</output>
      <output data-testid="favorites">{JSON.stringify(store.favoriteIds)}</output>
      <output data-testid="recent">{JSON.stringify(store.recentlyViewedIds)}</output>
      <button type="button" onClick={() => store.addToCart({ productId: "product-1", quantity: 2 })}>افزودن دو عدد</button>
      <button type="button" onClick={() => store.addToCart({ productId: "product-1", quantity: 3 })}>افزودن سه عدد</button>
      <button type="button" onClick={() => store.removeCartEntries([{ productId: "product-1", quantity: 2 }])}>انتقال دو عدد</button>
      <button type="button" onClick={() => store.setQuantity("product-1", 150)}>تنظیم تعداد نامعتبر</button>
      <button type="button" onClick={() => store.setQuantity("product-1", 0)}>حذف تعداد صفر</button>
      <button type="button" onClick={() => store.toggleFavorite("product-1")}>تغییر علاقه‌مندی</button>
      {["a", "b", "c", "d", "e"].map((id) => (
        <button type="button" key={id} onClick={() => store.toggleCompare(id)}>مقایسه {id}</button>
      ))}
      {Array.from({ length: 10 }, (_, index) => (
        <button type="button" key={index} onClick={() => store.recordViewedProduct("recent-" + index)}>
          بازدید {index}
        </button>
      ))}
    </section>
  );
}

describe("StoreProvider local state", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("nova-store-cart-v1", "{invalid-json");
  });

  it("recovers malformed storage and centralizes cart, wishlist, comparison and recent history rules", () => {
    render(
      <StoreProvider>
        <StoreHarness />
      </StoreProvider>,
    );

    expect(screen.getByTestId("cart")).toHaveTextContent("[]");

    fireEvent.click(screen.getByRole("button", { name: "افزودن دو عدد" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن سه عدد" }));
    expect(JSON.parse(screen.getByTestId("cart").textContent ?? "[]")).toEqual([
      { productId: "product-1", quantity: 5 },
    ]);

    fireEvent.click(screen.getByRole("button", { name: "انتقال دو عدد" }));
    expect(JSON.parse(screen.getByTestId("cart").textContent ?? "[]")).toEqual([
      { productId: "product-1", quantity: 3 },
    ]);

    fireEvent.click(screen.getByRole("button", { name: "تنظیم تعداد نامعتبر" }));
    expect(JSON.parse(screen.getByTestId("cart").textContent ?? "[]")[0].quantity).toBe(99);
    fireEvent.click(screen.getByRole("button", { name: "حذف تعداد صفر" }));
    expect(screen.getByTestId("cart")).toHaveTextContent("[]");

    fireEvent.click(screen.getByRole("button", { name: "تغییر علاقه‌مندی" }));
    expect(screen.getByTestId("favorites")).toHaveTextContent('["product-1"]');
    fireEvent.click(screen.getByRole("button", { name: "تغییر علاقه‌مندی" }));
    expect(screen.getByTestId("favorites")).toHaveTextContent("[]");

    for (const id of ["a", "b", "c", "d", "e"]) {
      fireEvent.click(screen.getByRole("button", { name: "مقایسه " + id }));
    }
    expect(JSON.parse(screen.getByTestId("compare").textContent ?? "[]")).toEqual(["a", "b", "c", "d"]);

    for (let index = 0; index < 10; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "بازدید " + index }));
    }
    const recent = JSON.parse(screen.getByTestId("recent").textContent ?? "[]") as string[];
    expect(recent).toHaveLength(8);
    expect(recent[0]).toBe("recent-9");
    expect(recent[7]).toBe("recent-2");
    expect(JSON.parse(window.localStorage.getItem("nova-store-recently-viewed-v1") ?? "[]")).toEqual(recent);


  });
});


describe("parseCartSnapshot persisted-data validation", () => {
  it("keeps only valid integer quantities from 1 through 99", () => {
    const snapshot = JSON.stringify([
      { productId: "zero", quantity: 0 },
      { productId: "negative", quantity: -1 },
      { productId: "fractional", quantity: 1.5 },
      { productId: "over-limit", quantity: 100 },
      { productId: "", quantity: 2 },
      { productId: "valid-min", quantity: 1 },
      { productId: "valid-max", quantity: 99, variantId: "black", color: "black" },
    ]);

    expect(parseCartSnapshot(snapshot)).toEqual([
      { productId: "valid-min", quantity: 1 },
      { productId: "valid-max", quantity: 99, variantId: "black", color: "black" },
    ]);
  });

  it("recovers safely from malformed, null and non-array snapshots", () => {
    expect(parseCartSnapshot("{invalid-json")).toEqual([]);
    expect(parseCartSnapshot("null")).toEqual([]);
    expect(parseCartSnapshot(JSON.stringify({ productId: "single", quantity: 1 }))).toEqual([]);
  });
});
