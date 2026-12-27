import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StoreProvider } from "@/components/store/store-provider";
import { AuthProvider } from "@/components/account/auth-provider";
import { StoreHeader } from "./store-header";

const meta = {
  title: "Layout/StoreHeader",
  component: StoreHeader,
  decorators: [
    (Story) => (
      <AuthProvider>
        <StoreProvider>
          <div style={{ minHeight: 180, background: "#f7f9fa" }}>
            <Story />
            <div style={{ padding: 32 }}>پیش‌نمایش هدر NOVA در چیدمان ترکیبی تیره و روشن.</div>
          </div>
        </StoreProvider>
      </AuthProvider>
    ),
  ],
} satisfies Meta<typeof StoreHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
