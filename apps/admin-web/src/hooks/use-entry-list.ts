import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

type EntryListOptions<Entry> = {
  queryKey: QueryKey;
  /** Gets the entries that belong together, in their new order. */
  sendOrder: (entries: Entry[]) => Promise<void>;
  sendDeletion: (id: number) => Promise<void>;
};

/** Reorders and deletes the entries of a list that a query has loaded. */
export const useEntryList = <Entry extends { id: number }>({
  queryKey,
  sendOrder,
  sendDeletion,
}: EntryListOptions<Entry>) => {
  const queryClient = useQueryClient();
  const mutationKey = ["reorder", ...queryKey];

  const { mutate: reorder } = useMutation({
    mutationKey,
    mutationFn: sendOrder,
    // One after the other, because each request holds the whole order and the last one has to win.
    scope: { id: mutationKey.join() },
    onMutate: async (entries) => {
      await queryClient.cancelQueries({ queryKey });
      const moved = new Set(entries.map(({ id }) => id));
      queryClient.setQueryData<Entry[]>(queryKey, (current = []) => [
        ...current.filter(({ id }) => !moved.has(id)),
        ...entries,
      ]);
    },
    onSettled: async () => {
      // An answer in between would show an order that is already out of date.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        await queryClient.invalidateQueries({ queryKey });
      }
    },
  });
  const { mutate: remove } = useMutation({
    mutationFn: sendDeletion,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  return { reorder, remove };
};
