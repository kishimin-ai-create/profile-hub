import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stats } from "./Stats";

const meta = {
  component: Stats,
  args: { values: { 登録数: 6, リンクあり: 5, 画像あり: 3 } },
} satisfies Meta<typeof Stats>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
