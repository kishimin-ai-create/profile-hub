import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { DeleteButton } from "./DeleteButton";

test.each([
  ["Escape", "{Escape}", 0],
  ["cancelling", "{Enter}", 0],
  ["confirming", "{Tab}{Enter}", 1],
])("after %s the keyboard goes on from the button", async (_, keys, deletions) => {
  const onDelete = vi.fn<() => void>();
  render(<DeleteButton name={"Tea"} onDelete={onDelete} />);
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  expect(await screen.findByRole("button", { name: "キャンセル" })).toHaveFocus();

  await userEvent.keyboard(keys);

  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "「Tea」を削除" })).toHaveFocus();
  });
  expect(onDelete).toHaveBeenCalledTimes(deletions);
});
