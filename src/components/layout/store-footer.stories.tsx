import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StoreFooter } from "./store-footer";

const meta = {
  title: "Layout/StoreFooter",
  component: StoreFooter,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StoreFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
