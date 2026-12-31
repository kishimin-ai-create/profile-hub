import { asc, eq } from "drizzle-orm";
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
};

/** Keeps the favourites in D1. */
export const createFavouriteRepository = (database: DrizzleD1Database): FavouriteRepository => ({
  list: () =>
    database
      .select(columns)
      .from(favourites)
      .orderBy(asc(favourites.displayOrder), asc(favourites.id))
      .all(),
  find: (id) => database.select(columns).from(favourites).where(eq(favourites.id, id)).get(),
  create: (input) => database.insert(favourites).values(input).returning(columns).get(),
  update: (id, input) =>
    database.update(favourites).set(input).where(eq(favourites.id, id)).returning(columns).get(),
  remove: (id) => database.delete(favourites).where(eq(favourites.id, id)).returning(columns).get(),
  reorder: (ids) =>
    setOrder(database, ids, (id, displayOrder) =>
      database.update(favourites).set({ displayOrder }).where(eq(favourites.id, id)),
    ),
});
