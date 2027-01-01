/** A list gets a new order, which names the entries that belong together, or loses an entry. */
export type Change = { order: number[] } | { deleted: number };

const applyChange = <Entry extends { id: number }>(entries: Entry[], change: Change) => {
  if ("deleted" in change) {
    return entries.filter(({ id }) => id !== change.deleted);
  }
  const { order } = change;
  return [
    ...entries.filter(({ id }) => !order.includes(id)),
    ...order.flatMap((id) => entries.filter((entry) => entry.id === id)),
  ];
};

/** The list as it will be. Applying a change that the list already contains changes nothing. */
export const applyChanges = <Entry extends { id: number }>(
  entries: readonly Entry[],
  changes: readonly Change[],
) => changes.reduce(applyChange<Entry>, [...entries]);
