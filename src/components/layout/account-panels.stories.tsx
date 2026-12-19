import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AccountPanels } from "./account-panels";

const meta = {
  title: "Account/AccountPanels",
  component: AccountPanels,
  args: {
    kind: "admin",
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 980, padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AccountPanels>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AdminDemo: Story = {};

export const AddressBook: Story = {
  args: {
    kind: "addresses",
  },
};
