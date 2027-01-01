import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { useEntryList } from "./use-entry-list";

type Entry = { id: number };

type Actions = ReturnType<typeof useEntryList<Entry>>;

const entries = (...ids: number[]) => ids.map((id) => ({ id }));

/** Uses a list next to another one. Nothing is answered before the test says so. */
const start = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const loadList = vi.fn<() => Promise<Entry[]>>().mockResolvedValue(entries(1, 2, 3));
  const loadOther = vi.fn<() => Promise<Entry[]>>().mockResolvedValue(entries(9));
  const answers: (() => void)[] = [];
  const waitForAnswer = () => new Promise<void>((resolve) => answers.push(resolve));
  const sendOrder = vi.fn<(entries: Entry[]) => Promise<void>>().mockImplementation(waitForAnswer);
  const sendDeletion = vi.fn<(id: number) => Promise<void>>().mockResolvedValue();
  const sendOtherOrder = vi.fn<() => Promise<void>>().mockImplementation(waitForAnswer);

  const { result } = renderHook(
    () => ({
      list: useQuery({ queryKey: ["list"], queryFn: loadList }),
      other: useQuery({ queryKey: ["other"], queryFn: loadOther }),
      actions: useEntryList<Entry>({
        queryKey: ["list"],
        sendOrder,
        sendDeletion,
      }),
      otherActions: useEntryList<Entry>({
        queryKey: ["other"],
        sendOrder: sendOtherOrder,
        sendDeletion: () => Promise.resolve(),
      }),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  await waitFor(() => {
    expect(result.current.list.data).toEqual(entries(1, 2, 3));
    expect(result.current.other.data).toEqual(entries(9));
  });
  const answerNext = async () => {
    await waitFor(() => {
      expect(answers).not.toHaveLength(0);
    });
    await act(async () => {
      answers.shift()?.();
      await Promise.resolve();
    });
  };
  return { result, client, loadList, loadOther, sendOrder, sendDeletion, answerNext };
};

describe("reordering", () => {
  test("shows the new order at once and keeps the entries that were not named", async () => {
    const { result } = await start();

    act(() => {
      result.current.actions.reorder(entries(3, 2));
    });

    await waitFor(() => {
      expect(result.current.list.data).toEqual(entries(1, 3, 2));
    });
  });

  test("ignores an older answer that arrives afterwards", async () => {
    const { result, client, loadList, loadOther } = await start();
    const late: ((value: Entry[]) => void)[] = [];
    const answerLater = () => new Promise<Entry[]>((resolve) => late.push(resolve));
    loadList.mockImplementationOnce(answerLater);
    loadOther.mockImplementationOnce(answerLater);
    act(() => {
      void client.refetchQueries();
    });

    act(() => {
      result.current.actions.reorder(entries(3, 2, 1));
    });
    await waitFor(() => {
      expect(result.current.list.data).toEqual(entries(3, 2, 1));
    });
    act(() => {
      late.forEach((answer) => {
        answer(entries(7));
      });
    });

    // The other list was not touched, so its answer counts.
    await waitFor(() => {
      expect(result.current.other.data).toEqual(entries(7));
    });
    expect(result.current.list.data).toEqual(entries(3, 2, 1));
  });

  test("sends one order after the other, and loads only this list, after the last one", async () => {
    const { result, loadList, loadOther, sendOrder, answerNext } = await start();
    act(() => {
      result.current.actions.reorder(entries(2, 1, 3));
      result.current.actions.reorder(entries(2, 3, 1));
    });

    await waitFor(() => {
      expect(result.current.list.data).toEqual(entries(2, 3, 1));
    });
    expect(sendOrder).toHaveBeenCalledTimes(1);
    await answerNext();
    await waitFor(() => {
      expect(sendOrder).toHaveBeenCalledTimes(2);
    });
    expect(loadList).toHaveBeenCalledTimes(1);
    await answerNext();

    await waitFor(() => {
      expect(loadList).toHaveBeenCalledTimes(2);
    });
    expect(loadOther).toHaveBeenCalledTimes(1);
  });

  test("does not wait for the order of another list", async () => {
    const { result, loadOther, loadList, sendOrder, answerNext } = await start();
    act(() => {
      result.current.actions.reorder(entries(2, 1, 3));
      result.current.otherActions.reorder(entries(9));
    });

    await waitFor(() => {
      expect(sendOrder).toHaveBeenCalledOnce();
    });
    await answerNext();
    await answerNext();

    await waitFor(() => {
      expect([loadList.mock.calls.length, loadOther.mock.calls.length]).toEqual([2, 2]);
    });
  });
});

test("an order also works when the list has not been loaded", async () => {
  const sendOrder = vi.fn<(entries: Entry[]) => Promise<void>>().mockResolvedValue();
  const client = new QueryClient();
  const { result } = renderHook(
    () =>
      useEntryList<Entry>({
        queryKey: ["list"],
        sendOrder,
        sendDeletion: vi.fn<() => Promise<void>>(),
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );

  act(() => {
    result.current.reorder(entries(2, 1));
  });

  await waitFor(() => {
    expect(sendOrder).toHaveBeenCalledOnce();
  });
  expect(client.getQueryData(["list"])).toEqual(entries(2, 1));
});

test("a deletion shows at once and waits for the order that was sent before", async () => {
  const { result, sendDeletion, answerNext } = await start();

  act(() => {
    result.current.actions.reorder(entries(2, 1, 3));
    result.current.actions.remove(3);
  });
  await waitFor(() => {
    expect(result.current.list.data).toEqual(entries(2, 1));
  });
  expect(sendDeletion).not.toHaveBeenCalled();
  await answerNext();

  await waitFor(() => {
    expect(sendDeletion).toHaveBeenCalledExactlyOnceWith(3, expect.anything());
  });
});

test.each([
  [
    "a deletion",
    ({ remove }: Actions) => {
      remove(1);
    },
  ],
  [
    "an order",
    ({ reorder }: Actions) => {
      reorder(entries(3, 2, 1));
    },
  ],
])("%s that fails is taken back, even when nothing can be loaded", async (_, change) => {
  const { result, loadList, sendOrder, sendDeletion } = await start();
  const offline = new Error("offline");
  loadList.mockRejectedValue(offline);
  sendOrder.mockRejectedValue(offline);
  sendDeletion.mockRejectedValue(offline);

  act(() => {
    change(result.current.actions);
  });

  await waitFor(() => {
    expect(loadList.mock.calls.length).toBeGreaterThan(1);
  });
  expect(result.current.list.data).toEqual(entries(1, 2, 3));
});

describe("when nothing can be loaded", () => {
  const offline = new Error("offline");

  test("several changes that fail are all taken back", async () => {
    const { result, client, loadList, sendDeletion } = await start();
    loadList.mockRejectedValue(offline);
    sendDeletion.mockRejectedValue(offline);

    act(() => {
      result.current.actions.remove(1);
      result.current.actions.remove(2);
    });
    await waitFor(() => {
      expect(client.isMutating()).toBe(0);
    });

    expect(result.current.list.data).toEqual(entries(1, 2, 3));
  });

  test.each([
    ["first", 1, entries(2, 3)],
    ["second", 2, entries(1, 3)],
  ])("only the change that was saved stays, the %s", async (_, saved, left) => {
    const { result, client, loadList, sendDeletion } = await start();
    loadList.mockRejectedValue(offline);
    const answers = new Map([[saved, Promise.resolve()]]);
    sendDeletion.mockImplementation((id) => answers.get(id) ?? Promise.reject(offline));

    act(() => {
      result.current.actions.remove(1);
      result.current.actions.remove(2);
    });
    await waitFor(() => {
      expect(sendDeletion).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(client.isMutating()).toBe(0);
    });

    expect(result.current.list.data).toEqual(left);
  });

  test("the next change starts from what is known by then", async () => {
    const { result, client, loadList, sendDeletion } = await start();
    act(() => {
      result.current.actions.remove(1);
    });
    await waitFor(() => {
      expect(client.isMutating()).toBe(0);
    });
    loadList.mockResolvedValue(entries(5, 6));
    await act(() => client.refetchQueries({ queryKey: ["list"] }));
    sendDeletion.mockRejectedValue(offline);
    loadList.mockRejectedValue(offline);

    act(() => {
      result.current.actions.remove(5);
    });
    await waitFor(() => {
      expect(client.isMutating()).toBe(0);
    });

    expect(result.current.list.data).toEqual(entries(5, 6));
  });
});

test("deleting loads this list again, and no other", async () => {
  const { result, loadList, loadOther } = await start();

  act(() => {
    result.current.actions.remove(1);
  });

  await waitFor(() => {
    expect(loadList).toHaveBeenCalledTimes(2);
  });
  expect(loadOther).toHaveBeenCalledTimes(1);
});
