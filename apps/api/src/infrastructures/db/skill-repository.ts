import { asc, eq, sql } from "drizzle-orm";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type SkillRepository } from "../../usecases/content";
import { skills } from "./schema";
import { setOrder } from "./set-order";

const columns = {
  id: skills.id,
  name: skills.name,
  displayOrder: skills.displayOrder,
  updatedAt: skills.updatedAt,
};

/** Keeps the technical stack in D1. */
export const createSkillRepository = (database: DrizzleD1Database): SkillRepository => ({
  list: () =>
    database.select(columns).from(skills).orderBy(asc(skills.displayOrder), asc(skills.id)).all(),
  create: (input) => database.insert(skills).values(input).returning(columns).get(),
  update: (id, input) =>
    database.update(skills).set(input).where(eq(skills.id, id)).returning(columns).get(),
  remove: (id) => database.delete(skills).where(eq(skills.id, id)).returning(columns).get(),
  // An entry that only moved was not changed, so it keeps its time.
  reorder: (ids) =>
    setOrder(database, ids, (id, displayOrder) =>
      database
        .update(skills)
        .set({ displayOrder, updatedAt: sql`${skills.updatedAt}` })
        .where(eq(skills.id, id)),
    ),
});
