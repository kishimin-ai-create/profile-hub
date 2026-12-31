import { type BatchItem } from "drizzle-orm/batch";
import { type DrizzleD1Database } from "drizzle-orm/d1";

/** Gives each entry its place, all in one batch, so that a failure changes nothing. */
export const setOrder = async (
  database: DrizzleD1Database,
  ids: readonly number[],
  place: (id: number, displayOrder: number) => BatchItem<"sqlite">,
) => {
  const [first, ...others] = ids.map((id, index) => place(id, index));
  if (first !== undefined) {
    await database.batch([first, ...others]);
  }
};
