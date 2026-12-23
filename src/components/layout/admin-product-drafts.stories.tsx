import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AdminProductDrafts } from "./admin-product-drafts";

const meta = {
  title: "Admin/ProductDrafts",
  component: AdminProductDrafts,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Local-only product draft workflow. Records remain in this browser and never enter the published catalog.",
      },
    },
  },
} satisfies Meta<typeof AdminProductDrafts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EmptyDraftList: Story = {};
