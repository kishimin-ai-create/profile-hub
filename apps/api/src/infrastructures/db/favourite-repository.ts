import { asc, eq, sql } from "drizzle-orm";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type FavouriteRepository } from "../../usecases/content";
import { favourites } from "./schema";
import { setOrder } from "./set-order";

const columns = {
  id: favourites.id,
  name: favourites.name,
  description: favourites.description,
  link: favourites.link,
  displayOrder: favourites.displayOrder,
  updatedAt: favourites.updatedAt,
};

/** Keeps the favourites in D1. */
export const createFavouriteRepository = (database: DrizzleD1Database): FavouriteRepository => ({
  list: () =>
    database
      .select(columns)
      .from(favourites)
      .orderBy(asc(favourites.displayOrder), asc(favourites.id))
      .all(),
  create: (input) => database.insert(favourites).values(input).returning(columns).get(),
  update: (id, input) =>
    database.update(favourites).set(input).where(eq(favourites.id, id)).returning(columns).get(),
  remove: (id) => database.delete(favourites).where(eq(favourites.id, id)).returning(columns).get(),
  // An entry that only moved was not changed, so it keeps its time.
  reorder: (ids) =>
    setOrder(database, ids, (id, displayOrder) =>
      database
        .update(favourites)
        .set({ displayOrder, updatedAt: sql`${favourites.updatedAt}` })
        .where(eq(favourites.id, id)),
    ),
});
