import { asc, eq } from "drizzle-orm";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type SkillRepository } from "../../usecases/content";
import { skills } from "./schema";
import { setOrder } from "./set-order";

const columns = {
  id: skills.id,
  name: skills.name,
  displayOrder: skills.displayOrder,
};

/** Keeps the technical stack in D1. */
export const createSkillRepository = (database: DrizzleD1Database): SkillRepository => ({
  list: () =>
    database.select(columns).from(skills).orderBy(asc(skills.displayOrder), asc(skills.id)).all(),
  find: (id) => database.select(columns).from(skills).where(eq(skills.id, id)).get(),
  create: (input) => database.insert(skills).values(input).returning(columns).get(),
  update: (id, input) =>
    database.update(skills).set(input).where(eq(skills.id, id)).returning(columns).get(),
  remove: (id) => database.delete(skills).where(eq(skills.id, id)).returning(columns).get(),
  reorder: (ids) =>
    setOrder(database, ids, (id, displayOrder) =>
      database.update(skills).set({ displayOrder }).where(eq(skills.id, id)),
    ),
});
