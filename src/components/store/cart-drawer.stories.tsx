import { useEffect } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { products } from "@/data/products";
import { StoreProvider, useStore } from "./store-provider";
import { CartDrawer } from "./cart-drawer";

const sampleProduct = products.find((product) => product.image) ?? products[0];

function SeedCart() {
  const { cart, isReady, addToCart } = useStore();

  useEffect(() => {
    if (isReady && !cart.some((item) => item.productId === sampleProduct.id)) {
      addToCart({
        productId: sampleProduct.id,
        variantId: sampleProduct.variants[0]?.id,
        color: sampleProduct.colors[0],
      });
    }
  }, [addToCart, cart, isReady]);

  return null;
}

const meta = {
  title: "Store/CartDrawer",
  component: CartDrawer,
  decorators: [
    (Story) => (
      <StoreProvider>
        <SeedCart />
        <div style={{ minHeight: 230, padding: 24 }}>
          <p>افزودن و حذف کالا در این پیش‌نمایش فقط state محلی Storybook را تغییر می‌دهد.</p>
          <Story />
        </div>
      </StoreProvider>
    ),
  ],
} satisfies Meta<typeof CartDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithItem: Story = {};
