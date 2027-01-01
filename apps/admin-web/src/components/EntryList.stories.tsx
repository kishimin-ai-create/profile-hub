import type { Meta, StoryObj } from "@storybook/react-vite";
import { EntryList } from "./EntryList";

type Entry = { id: number; name: string };

const entries: Entry[] = [
  { id: 1, name: "夜の散歩" },
  { id: 2, name: "とても長い名前がついた、二行になるかもしれない見本の好きなもの" },
];

const meta = {
  component: EntryList<Entry>,
  args: {
    entries,
    nameOf: ({ name }) => name,
    children: ({ name }) => name,
    actions: { reorder: () => undefined, remove: () => undefined },
    editLink: () => undefined,
  },
} satisfies Meta<typeof EntryList<Entry>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};

export const Empty: Story = { args: { entries: [] } };
