import {
  type QueryKey,
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import { applyChanges, type Change } from "@/utils/apply-changes";

const mutationKeyOf = (queryKey: QueryKey) => ["change", ...queryKey];

/**
 * Shows a list with the changes that the API has not answered yet. The query itself holds only what
 * the API confirmed, so a change that fails disappears, and loading again cannot undo one.
 */
export const useShownEntries = (queryKey: QueryKey) => {
  const changes = useMutationState({
    filters: { mutationKey: mutationKeyOf(queryKey), status: "pending" },
    select: ({ state }) => state.variables as Change,
  });
  return <Entry extends { id: number }>(entries: readonly Entry[]) =>
    applyChanges(entries, changes);
};

type Requests = {
  sendOrder: (ids: number[]) => Promise<void>;
  sendDeletion: (id: number) => Promise<void>;
};

/** Reorders and deletes the entries of a list that a query has loaded. */
export const useEntryList = (queryKey: QueryKey, { sendOrder, sendDeletion }: Requests) => {
  const queryClient = useQueryClient();
  const mutationKey = mutationKeyOf(queryKey);

  const { mutate } = useMutation({
    mutationKey,
    mutationFn: (change: Change) =>
      "deleted" in change ? sendDeletion(change.deleted) : sendOrder(change.order),
    // One after the other, because an order names every entry and has to match what is there.
    scope: { id: mutationKey.join() },
    onSuccess: async (_answer, change) => {
      // An answer on its way may be from before the change.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<{ id: number }[]>(
        queryKey,
        (entries) => entries && applyChanges(entries, [change]),
      );
    },
    onSettled: () => {
      // Not awaited, because a failed change would stay visible until the list is loaded.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  return {
    reorder: (entries: readonly { id: number }[]) => {
      mutate({ order: entries.map(({ id }) => id) });
    },
    remove: (id: number) => {
      mutate({ deleted: id });
    },
  };
};
