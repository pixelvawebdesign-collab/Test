import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StoreProvider } from "./store-provider";
import { products } from "@/data/products";
import { ProductQuickView } from "./product-quick-view";

const sampleProduct =
  products.find((product) => product.image && product.gallery.length > 0) ?? products[0];

const meta = {
  title: "Store/ProductQuickView",
  component: ProductQuickView,
  args: {
    product: sampleProduct,
  },
  decorators: [
    (Story) => (
      <StoreProvider>
        <div style={{ maxWidth: 620, minHeight: 160, padding: 24 }}>
          <Story />
        </div>
      </StoreProvider>
    ),
  ],
} satisfies Meta<typeof ProductQuickView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ProductWithNoPrice: Story = {
  args: {
    product: products.find((product) => product.price.amount === null) ?? sampleProduct,
  },
};

const onePlusPad = products.find((product) => product.id === "oneplus-pad-3") ?? sampleProduct;
const applePencil = products.find((product) => product.id === "apple-pencil-pro") ?? sampleProduct;

export const DeviceWithVerifiedAccessories: Story = {
  args: {
    product: onePlusPad,
  },
};

export const AccessoryWithExactDeviceMatches: Story = {
  args: {
    product: applePencil,
  },
};
