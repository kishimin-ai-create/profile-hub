import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextField } from "./TextField";

const meta = { component: TextField, args: { label: "名前" } } satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Filled: Story = { args: { defaultValue: "見本 花子" } };

export const Invalid: Story = { args: { error: "名前を入力してください。" } };
