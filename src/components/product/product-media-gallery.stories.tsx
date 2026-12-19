import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { products } from "@/data/products";
import { ProductMediaGallery } from "./product-media-gallery";

const sampleProduct =
  products.find((product) => product.gallery.length > 1) ??
  products.find((product) => product.image) ??
  products[0];

const meta = {
  title: "Product/ProductMediaGallery",
  component: ProductMediaGallery,
  args: {
    product: sampleProduct,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 620, padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProductMediaGallery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ImageFallback: Story = {
  args: {
    product: products.find((product) => !product.image && product.gallery.length === 0) ?? products[0],
  },
};
