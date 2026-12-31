import { asc, eq, sql } from "drizzle-orm";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type LinkRepository } from "../../usecases/content";
import { socialLinks } from "./schema";
import { setOrder } from "./set-order";

const columns = {
  id: socialLinks.id,
  section: socialLinks.section,
  kind: socialLinks.kind,
  url: socialLinks.url,
  displayOrder: socialLinks.displayOrder,
  updatedAt: socialLinks.updatedAt,
};

/** Keeps the contact links of both sections in D1. */
export const createLinkRepository = (database: DrizzleD1Database): LinkRepository => ({
  list: (section) =>
    database
      .select(columns)
      .from(socialLinks)
      .where(section && eq(socialLinks.section, section))
      .orderBy(asc(socialLinks.displayOrder), asc(socialLinks.id))
      .all(),
  create: (input) => database.insert(socialLinks).values(input).returning(columns).get(),
  update: (id, input) =>
    database.update(socialLinks).set(input).where(eq(socialLinks.id, id)).returning(columns).get(),
  remove: (id) =>
    database.delete(socialLinks).where(eq(socialLinks.id, id)).returning(columns).get(),
  // An entry that only moved was not changed, so it keeps its time.
  reorder: (ids) =>
    setOrder(database, ids, (id, displayOrder) =>
      database
        .update(socialLinks)
        .set({ displayOrder, updatedAt: sql`${socialLinks.updatedAt}` })
        .where(eq(socialLinks.id, id)),
    ),
});
