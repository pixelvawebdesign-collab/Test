import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StoreProvider } from "@/components/store/store-provider";
import { StoreMobileNavigation } from "./store-mobile-navigation";

const meta = {
  title: "Layout/StoreMobileNavigation",
  component: StoreMobileNavigation,
  decorators: [
    (Story) => (
      <StoreProvider>
        <div style={{ minHeight: 180, position: "relative" }}>
          <Story />
        </div>
      </StoreProvider>
    ),
  ],
  parameters: { viewport: { defaultViewport: "mobile1" } },
} satisfies Meta<typeof StoreMobileNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
