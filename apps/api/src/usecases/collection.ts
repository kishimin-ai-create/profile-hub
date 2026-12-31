import { type Section } from "@profile-hub/types";

import { ApplicationError } from "../errors/application-error";
import { requireReordering } from "./order";

/** What the administrator manages as an ordered list. */
export type CollectionRepository<Input, Entry extends Input & Readonly<{ id: number }>> = Readonly<{
  /** In the order of the administrator, and of one section if the entries have one. */
  list: (section?: Section) => Promise<Entry[]>;
  find: (id: number) => Promise<Entry | undefined>;
  create: (input: Input) => Promise<Entry>;
  /** Changes nothing and returns nothing when the entry does not exist. */
  update: (id: number, input: Input) => Promise<Entry | undefined>;
  remove: (id: number) => Promise<Readonly<{ id: number }> | undefined>;
  reorder: (ids: readonly number[]) => Promise<void>;
}>;

type Entries = Readonly<{ id: number }>;

const requireEntry = <Entry>(entry: Entry | undefined) => {
  if (entry === undefined) {
    throw new ApplicationError("not_found", "This entry does not exist.");
  }
  return entry;
};

/** Finds one entry, or fails. */
export const getEntry = async <Input, Entry extends Input & Entries>(
  { find }: Pick<CollectionRepository<Input, Entry>, "find">,
  id: number,
) => requireEntry(await find(id));

/** Replaces an entry, or fails when it does not exist. */
export const updateEntry = async <Input, Entry extends Input & Entries>(
  { update }: Pick<CollectionRepository<Input, Entry>, "update">,
  id: number,
  input: Input,
) => requireEntry(await update(id, input));

/** Deletes an entry for good, or fails when it does not exist. */
export const deleteEntry = async <Input, Entry extends Input & Entries>(
  { remove }: Pick<CollectionRepository<Input, Entry>, "remove">,
  id: number,
) => {
  requireEntry(await remove(id));
};

/** Puts the entries in a new order, those of one section if they have one. */
export const reorderEntries = async <Input, Entry extends Input & Entries>(
  { list, reorder }: Pick<CollectionRepository<Input, Entry>, "list" | "reorder">,
  { ids, section }: Readonly<{ ids: readonly number[]; section?: Section | undefined }>,
) => {
  const entries = await list(section);
  requireReordering(
    entries.map(({ id }) => id),
    ids,
  );
  await reorder(ids);
};
