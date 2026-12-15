import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StoreProvider } from "@/components/store/store-provider";
import { products } from "@/data/products";
import { ProductCard } from "./product-card";

const sampleProduct = products.find((product) => product.id === "apple-iphone-18-pro") ?? products[0];

const meta = {
  title: "Product/ProductCard",
  component: ProductCard,
  args: {
    product: sampleProduct,
  },
  decorators: [
    (Story) => (
      <StoreProvider>
        <div style={{ maxWidth: 360, padding: 16 }}>
          <Story />
        </div>
      </StoreProvider>
    ),
  ],
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Smartphone: Story = {};

export const Tablet: Story = {
  args: {
    product: products.find((product) => product.id === "xiaomi-pad-8") ?? sampleProduct,
  },
};
