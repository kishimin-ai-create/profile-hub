export const directions = { up: -1, down: 1 } as const;

export type Direction = keyof typeof directions;

/** Whether there is a place in that direction. */
export const canMove = (count: number, index: number, direction: Direction) => {
  const target = index + directions[direction];
  return target >= 0 && target < count;
};

/** Exchanges an entry with its neighbour. At the end of the list nothing changes. */
export const moveEntry = <Entry>(
  entries: readonly Entry[],
  index: number,
  direction: Direction,
): Entry[] => {
  if (!canMove(entries.length, index, direction)) {
    return [...entries];
  }
  const moved = entries.slice(index, index + 1);
  return entries.toSpliced(index, 1).toSpliced(index + directions[direction], 0, ...moved);
};
