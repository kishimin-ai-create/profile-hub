import { ApplicationError } from "../errors/application-error";

/** Whether both lists have the same ids, each of them once. */
export const isReordering = (current: readonly number[], next: readonly number[]) =>
  current.length === next.length &&
  new Set(next).size === next.length &&
  next.every((id) => current.includes(id));

/** Refuses an order that leaves an entry out or names one that is not in the list. */
export const requireReordering = (current: readonly number[], next: readonly number[]) => {
  if (!isReordering(current, next)) {
    throw new ApplicationError("invalid_input", "The input is invalid.", [
      { field: "ids", reason: "Name every entry of the list exactly once." },
    ]);
  }
};
