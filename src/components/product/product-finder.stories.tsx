import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ProductFinder } from "./product-finder";

const meta = {
  title: "Discovery/ProductFinder",
  component: ProductFinder,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof ProductFinder>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
