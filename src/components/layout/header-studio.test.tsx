import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderStudio } from "./header-studio";

vi.mock("@/components/account/auth-provider", () => ({
  useAuth: () => ({
    user: { email: "admin@example.test" },
    accessToken: "test-session-token",
    isReady: true,
  }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("HeaderStudio", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the initial configuration and labels publishing as unavailable", async () => {
    render(<HeaderStudio />);
    expect(await screen.findByRole("heading", { level: 1, name: /Header Studio/ })).toBeInTheDocument();
    expect(screen.getByLabelText("پریست چیدمان")).toHaveValue("cinematic-nova");
    expect(screen.getByText(/انتشار عمومی و تاریخچه نسخه‌ها/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ذخیره پیش‌نویس" })).toBeDisabled();
  });

  it("saves changed settings as a browser-local draft", async () => {
    render(<HeaderStudio />);
    const layout = await screen.findByLabelText("پریست چیدمان");
    fireEvent.change(layout, { target: { value: "minimal" } });
    const saveButton = screen.getByRole("button", { name: "ذخیره پیش‌نویس" });
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("در حافظه محلی همین مرورگر ذخیره شد");
    });
    expect(window.localStorage.getItem("nova-header-studio-draft-v1")).toContain('"layout":"minimal"');
    expect(saveButton).toBeDisabled();
  });
});
