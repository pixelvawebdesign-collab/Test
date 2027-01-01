import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { NOVA_DEFAULT_HEADER_CONFIG } from "@/features/header-studio/default-config";
import type { NavigationItem } from "@/features/header-studio/types";
import { NavigationManager } from "./navigation-manager";

function Harness() {
  const [items, setItems] = useState<NavigationItem[]>(NOVA_DEFAULT_HEADER_CONFIG.navigation);
  return <NavigationManager items={items} onChange={setItems} />;
}

describe("NavigationManager", () => {
  it("adds and edits a top-level navigation link", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "افزودن لینک اصلی" }));
    const title = screen.getByLabelText("عنوان فارسی");
    expect(title).toHaveValue("لینک جدید");
    fireEvent.change(title, { target: { value: "پیشنهادها" } });
    expect(screen.getByRole("button", { name: /پیشنهادها/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("نشانی مقصد"), { target: { value: "/offers" } });
    expect(screen.getByLabelText("نشانی مقصد")).toHaveValue("/offers");
  });

  it("adds a child link under a menu and exposes it in the tree", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: /دسته‌بندی‌ها/ }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن زیرلینک" }));
    expect(screen.getByLabelText("عنوان فارسی")).toHaveValue("لینک جدید");
    expect(screen.getByRole("button", { name: /لینک جدید/ })).toBeInTheDocument();
  });

  it("removes the selected navigation subtree", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: /دسته‌بندی‌ها/ }));
    fireEvent.click(screen.getByRole("button", { name: "حذف" }));
    expect(screen.queryByRole("button", { name: /دسته‌بندی‌ها/ })).not.toBeInTheDocument();
  });
});
