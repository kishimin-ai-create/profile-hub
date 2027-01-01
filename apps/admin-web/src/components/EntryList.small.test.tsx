import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { EntryList } from "./EntryList";

type Entry = { id: number; name: string };

const [a, b] = [
  { id: 1, name: "A" },
  { id: 2, name: "B" },
];
const onReorder = vi.fn<(entries: Entry[]) => void>();

const list = (entries: Entry[]) => (
  <>
    <input aria-label={"Elsewhere"} />
    <EntryList
      entries={entries}
      nameOf={({ name }) => name}
      actions={{ reorder: onReorder, remove: () => undefined }}
      editLink={() => undefined}
    >
      {({ name }) => name}
    </EntryList>
  </>
);
const button = (name: string) => screen.getByRole("button", { name });
describe("moving an entry", () => {
  test("hands the new order on and announces it", async () => {
    render(list([a, b]));

    await userEvent.click(button("「A」を 1 つ下へ"));
    expect(onReorder).toHaveBeenLastCalledWith([b, a]);
    expect(screen.getByRole("status")).toHaveTextContent("「A」を下に移動しました。");

    await userEvent.click(button("「B」を 1 つ上へ"));
    expect(screen.getByRole("status")).toHaveTextContent("「B」を上に移動しました。");
  });

  test("does nothing at the ends, and the buttons say so", async () => {
    onReorder.mockClear();
    render(list([a, b]));

    await userEvent.click(button("「A」を 1 つ上へ"));
    await userEvent.click(button("「B」を 1 つ下へ"));

    expect(onReorder).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(button("「A」を 1 つ上へ")).toHaveAttribute("aria-disabled", "true");
    expect(button("「A」を 1 つ下へ")).toHaveAttribute("aria-disabled", "false");
  });

  test("gives the focus back to the pressed button when the browser took it away", async () => {
    const { rerender } = render(list([a, b]));
    await userEvent.click(button("「A」を 1 つ下へ"));
    // A browser does this to an element that changes its place, and jsdom does not.
    button("「A」を 1 つ下へ").blur();

    rerender(list([b, a]));

    expect(button("「A」を 1 つ下へ")).toHaveFocus();
  });

  test("does not take the focus from another element", async () => {
    const { rerender } = render(list([a, b]));
    await userEvent.click(button("「A」を 1 つ下へ"));
    await userEvent.click(screen.getByLabelText("Elsewhere"));

    rerender(list([b, a]));

    expect(screen.getByLabelText("Elsewhere")).toHaveFocus();
  });
});

test("after a deletion the focus stays at the list, which says what happened", async () => {
  const { rerender } = render(list([a]));
  expect(screen.queryByText("まだ何も登録されていません。")).not.toBeInTheDocument();
  // Only the code moves the focus here. Pressing Tab skips the list itself.
  expect(screen.getByRole("group", { name: "一覧" })).toHaveAttribute("tabindex", "-1");
  await userEvent.click(button("「A」を削除"));
  await userEvent.click(button("削除する"));

  rerender(list([]));

  expect(screen.getByRole("status")).toHaveTextContent("「A」を削除しました。");
  expect(screen.getByText("まだ何も登録されていません。")).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByRole("group", { name: "一覧" })).toHaveFocus();
  });
});
