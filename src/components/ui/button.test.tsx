import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./button";

describe("Button", () => {
  it("renders its label and forwards click events", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>افزودن به سبد</Button>);
    const button = screen.getByRole("button", { name: "افزودن به سبد" });

    await user.click(button);

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("exposes the loading state and prevents interaction", () => {
    render(<Button loading>در حال ذخیره</Button>);
    const button = screen.getByRole("button", { name: "در حال ذخیره" });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("respects an explicitly disabled state", () => {
    render(<Button disabled>غیرفعال</Button>);

    expect(screen.getByRole("button", { name: "غیرفعال" })).toBeDisabled();
  });
});
