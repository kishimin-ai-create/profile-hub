import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { useEntryList, useShownEntries } from "./use-entry-list";
import { deferred } from "@/tests/deferred";

type Entry = { id: number };

const entries = (...ids: number[]) => ids.map((id) => ({ id }));
const offline = new Error("offline");

/** One request that the test answers when it wants to. */
const aRequest = () => {
  const calls: ReturnType<typeof deferred<void>>[] = [];
  const send = vi.fn<(change: number | number[]) => Promise<void>>().mockImplementation(() => {
    const call = deferred<void>();
    calls.push(call);
    return call.promise;
  });
  const settle = (finish: (call: ReturnType<typeof deferred<void>>) => void) =>
    waitFor(() => {
      expect(calls).not.toHaveLength(0);
      calls.splice(0, 1).forEach(finish);
    });
  return {
    send,
    succeed: () =>
      settle(({ resolve }) => {
        resolve();
      }),
    fail: () =>
      settle(({ reject }) => {
        reject(offline);
      }),
  };
};

/** Shows a list next to another one. */
const start = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const load = vi.fn<() => Promise<Entry[]>>().mockResolvedValue(entries(1, 2, 3));
  const loadOther = vi.fn<() => Promise<Entry[]>>().mockResolvedValue(entries(8, 9));
  const order = aRequest();
  const deletion = aRequest();
  const { result } = renderHook(
    () => ({
      shown: useShownEntries(["list"])(useQuery({ queryKey: ["list"], queryFn: load }).data ?? []),
      other: useShownEntries(["other"])(
        useQuery({ queryKey: ["other"], queryFn: loadOther }).data ?? [],
      ),
      actions: useEntryList(["list"], { sendOrder: order.send, sendDeletion: deletion.send }),
      otherActions: useEntryList(["other"], {
        sendOrder: () => Promise.resolve(),
        sendDeletion: () => Promise.resolve(),
      }),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  const shows = (...ids: number[]) =>
    waitFor(() => {
      expect(result.current.shown).toEqual(entries(...ids));
    });
  await shows(1, 2, 3);
  await waitFor(() => {
    expect(result.current.other).toEqual(entries(8, 9));
  });
  const reorder = (...ids: number[]) => {
    act(() => {
      result.current.actions.reorder(entries(...ids));
    });
  };
  const remove = (id: number) => {
    act(() => {
      result.current.actions.remove(id);
    });
  };
  return { result, client, load, loadOther, order, deletion, shows, reorder, remove };
};

describe("a change", () => {
  test("shows at once, without touching another list", async () => {
    const { result, reorder, remove, shows } = await start();

    reorder(3, 2, 1);
    remove(2);

    await shows(3, 1);
    expect(result.current.other).toEqual(entries(8, 9));
  });

  test("is sent after the one before it", async () => {
    const { order, deletion, reorder, remove, shows } = await start();

    reorder(3, 2, 1);
    remove(2);
    await shows(3, 1);

    expect(order.send).toHaveBeenCalledExactlyOnceWith([3, 2, 1]);
    expect(deletion.send).not.toHaveBeenCalled();
    await order.succeed();
    await waitFor(() => {
      expect(deletion.send).toHaveBeenCalledExactlyOnceWith(2);
    });
  });

  test("does not wait for a change of another list", async () => {
    const { result, reorder, loadOther } = await start();
    reorder(3, 2, 1);

    act(() => {
      result.current.otherActions.remove(8);
    });

    await waitFor(() => {
      expect(loadOther).toHaveBeenCalledTimes(2);
    });
  });

  test("stays visible while the list is loaded again", async () => {
    const { result, client, load, remove, shows } = await start();
    remove(1);
    await shows(2, 3);

    load.mockResolvedValue(entries(1, 2, 3, 4));
    await act(() => client.refetchQueries({ queryKey: ["list"] }));

    await waitFor(() => {
      expect(result.current.shown).toEqual(entries(2, 3, 4));
    });
  });
});

describe("a saved change", () => {
  test("stays when nothing can be loaded", async () => {
    const { client, load, deletion, remove, shows } = await start();
    load.mockRejectedValue(offline);
    remove(1);

    await deletion.succeed();
    await waitFor(() => {
      expect(client.isMutating()).toBe(0);
    });

    await shows(2, 3);
  });

  test("is not undone by an older answer, while another list still gets its own", async () => {
    const { result, client, load, loadOther, deletion, remove, shows } = await start();
    const [late, lateOther] = [deferred<Entry[]>(), deferred<Entry[]>()];
    load.mockReturnValueOnce(late.promise).mockRejectedValue(offline);
    loadOther.mockReturnValueOnce(lateOther.promise);
    remove(1);
    act(() => {
      void client.refetchQueries();
    });

    await deletion.succeed();
    await waitFor(() => {
      expect(client.isMutating()).toBe(0);
    });
    await act(async () => {
      late.resolve(entries(1, 2, 3));
      lateOther.resolve(entries(7));
      await Promise.all([late.promise, lateOther.promise]);
    });

    await waitFor(() => {
      expect(result.current.other).toEqual(entries(7));
    });
    await shows(2, 3);
  });

  test("loads this list again, and only after the last one", async () => {
    const { load, loadOther, order, reorder } = await start();
    reorder(2, 1, 3);
    reorder(2, 3, 1);

    await order.succeed();
    await waitFor(() => {
      expect(order.send).toHaveBeenCalledTimes(2);
    });
    expect(load).toHaveBeenCalledTimes(1);
    await order.succeed();

    await waitFor(() => {
      expect(load).toHaveBeenCalledTimes(2);
    });
    expect(loadOther).toHaveBeenCalledTimes(1);
  });
});

test("a failed change disappears, and a saved one before it stays", async () => {
  const { result, load, deletion, remove, shows } = await start();
  load.mockRejectedValue(offline);
  remove(1);
  remove(2);
  await shows(3);

  await deletion.succeed();
  await deletion.fail();

  await waitFor(() => {
    expect(result.current.shown).toEqual(entries(2, 3));
  });
});

test("a failed change disappears at once, even while the list is still loading", async () => {
  const { result, load, deletion, remove, shows } = await start();
  load.mockReturnValue(new Promise(() => undefined));
  remove(1);
  await shows(2, 3);

  await deletion.fail();

  await waitFor(() => {
    expect(result.current.shown).toEqual(entries(1, 2, 3));
  });
});
