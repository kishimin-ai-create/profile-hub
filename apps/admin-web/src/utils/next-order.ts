/** The place after every entry, for a new one. */
export const nextOrder = (entries: readonly { displayOrder: number }[]) =>
  Math.max(-1, ...entries.map(({ displayOrder }) => displayOrder)) + 1;
