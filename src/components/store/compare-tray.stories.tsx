import { useEffect } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { products } from "@/data/products";
import { StoreProvider, useStore } from "./store-provider";
import { CompareTray } from "./compare-tray";

const sampleProduct = products[0];

function SeedComparison() {
  const { compareIds, isReady, toggleCompare } = useStore();

  useEffect(() => {
    if (isReady && compareIds.length === 0) {
      toggleCompare(sampleProduct.id);
    }
  }, [compareIds.length, isReady, toggleCompare]);

  return null;
}

const meta = {
  title: "Store/CompareTray",
  component: CompareTray,
  decorators: [
    (Story) => (
      <StoreProvider>
        <SeedComparison />
        <div style={{ minHeight: 230, padding: 24 }}>
          <p>این tray نمونه، حداکثر چهار انتخاب را از state مشترک فروشگاه می‌خواند.</p>
          <Story />
        </div>
      </StoreProvider>
    ),
  ],
} satisfies Meta<typeof CompareTray>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneSelectedProduct: Story = {};
