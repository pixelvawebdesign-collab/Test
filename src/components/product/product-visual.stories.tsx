import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { products } from "@/data/products";
import { ProductVisual } from "./product-visual";

const phone = products.find((product) => product.id === "nothing-phone-4a") ?? products[0];
const meta = {
  title: "Product/ProductVisual",
  component: ProductVisual,
  args: {
    product: phone,
    size: "card",
  },
  argTypes: {
    size: {
      control: "inline-radio",
      options: ["card", "detail"],
    },
  },
} satisfies Meta<typeof ProductVisual>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Card: Story = {};

export const Detail: Story = {
  args: {
    size: "detail",
  },
};
