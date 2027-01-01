import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

type EntryListOptions<Entry> = {
  queryKey: QueryKey;
  /** Gets the entries that belong together, in their new order. */
  sendOrder: (entries: Entry[]) => Promise<void>;
  sendDeletion: (id: number) => Promise<void>;
};

type Change<Entry> = (entries: Entry[]) => Entry[];
/** What the API has for certain, and the changes that it has not answered yet. */
type Ledger<Entry> = { confirmed: Entry[]; pending: Change<Entry>[] };

const apply = <Entry>(entries: Entry[], changes: Change<Entry>[]) =>
  changes.reduce((current, change) => change(current), entries);

/** Reorders and deletes the entries of a list that a query has loaded. The change shows at once. */
export const useEntryList = <Entry extends { id: number }>({
  queryKey,
  sendOrder,
  sendDeletion,
}: EntryListOptions<Entry>) => {
  const queryClient = useQueryClient();
  const ledgerKey = ["changes", ...queryKey];

  const show = (ledger: Ledger<Entry>) => {
    queryClient.setQueryData(ledgerKey, ledger);
    queryClient.setQueryData(queryKey, apply(ledger.confirmed, ledger.pending));
  };
  const readLedger = (): Ledger<Entry> =>
    queryClient.getQueryData(ledgerKey) ?? {
      confirmed: queryClient.getQueryData(queryKey) ?? [],
      pending: [],
    };

  const start = async (change: Change<Entry>) => {
    await queryClient.cancelQueries({ queryKey });
    const { confirmed, pending } = readLedger();
    show({ confirmed, pending: [...pending, change] });
  };
  const inTurn = {
    // One after the other, because an order names every entry and has to match what is there.
    scope: { id: ledgerKey.join() },
    // The answers arrive in the order of the changes, so each belongs to the first one.
    onSuccess: () => {
      const { confirmed, pending } = readLedger();
      show({ confirmed: apply(confirmed, pending.slice(0, 1)), pending: pending.slice(1) });
    },
    onError: () => {
      const { confirmed, pending } = readLedger();
      show({ confirmed, pending: pending.slice(1) });
    },
    onSettled: async () => {
      // An answer in between would show a list that is already out of date.
      if (readLedger().pending.length === 0) {
        queryClient.removeQueries({ queryKey: ledgerKey });
        await queryClient.invalidateQueries({ queryKey });
      }
    },
  };
  const { mutate: reorder } = useMutation({
    ...inTurn,
    mutationFn: sendOrder,
    onMutate: (moved) => {
      const ids = new Set(moved.map(({ id }) => id));
      return start((entries) => [...entries.filter(({ id }) => !ids.has(id)), ...moved]);
    },
  });
  const { mutate: remove } = useMutation({
    ...inTurn,
    mutationFn: sendDeletion,
    onMutate: (deleted) => start((entries) => entries.filter(({ id }) => id !== deleted)),
  });

  return { reorder, remove };
};
