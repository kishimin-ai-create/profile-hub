import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

type EntryListOptions<Entry> = {
  queryKey: QueryKey;
  /** Gets the entries that belong together, in their new order. */
  sendOrder: (entries: Entry[]) => Promise<void>;
  sendDeletion: (id: number) => Promise<void>;
};

/** Reorders and deletes the entries of a list that a query has loaded. The change shows at once. */
export const useEntryList = <Entry extends { id: number }>({
  queryKey,
  sendOrder,
  sendDeletion,
}: EntryListOptions<Entry>) => {
  const queryClient = useQueryClient();
  const mutationKey = ["change", ...queryKey];

  const show = async (change: (current: Entry[]) => Entry[]) => {
    await queryClient.cancelQueries({ queryKey });
    const before = queryClient.getQueryData<Entry[]>(queryKey);
    queryClient.setQueryData(queryKey, before && change(before));
    return { before };
  };
  const inTurn = {
    mutationKey,
    // One after the other, because an order names every entry and has to match what is there.
    scope: { id: mutationKey.join() },
    // Loading again may fail as well, when the API cannot be reached.
    onError: (_error: unknown, _change: unknown, shown?: { before: Entry[] | undefined }) => {
      // Stryker disable next-line OptionalChaining: only missing if the change could not be shown.
      queryClient.setQueryData(queryKey, shown?.before);
    },
    onSettled: async () => {
      // An answer in between would show a list that is already out of date.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        await queryClient.invalidateQueries({ queryKey });
      }
    },
  };

  const { mutate: reorder } = useMutation({
    ...inTurn,
    mutationFn: sendOrder,
    onMutate: (entries) => {
      const moved = new Set(entries.map(({ id }) => id));
      return show((current) => [...current.filter(({ id }) => !moved.has(id)), ...entries]);
    },
  });
  const { mutate: remove } = useMutation({
    ...inTurn,
    mutationFn: sendDeletion,
    onMutate: (deleted) => show((current) => current.filter(({ id }) => id !== deleted)),
  });

  return { reorder, remove };
};
