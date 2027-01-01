import type { Meta, StoryObj } from "@storybook/react-vite";
import { SelectField } from "./SelectField";

const meta = {
  component: SelectField,
  args: { label: "分野", options: { engineering: "Engineering", hobby: "Hobby" } },
} satisfies Meta<typeof SelectField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Invalid: Story = { args: { error: "分野を選んでください。" } };
