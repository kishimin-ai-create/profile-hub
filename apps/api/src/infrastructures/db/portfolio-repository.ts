import { asc, eq } from "drizzle-orm";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type PortfolioRepository } from "../../usecases/portfolio";
import { portfolios } from "./schema";

const columns = {
  id: portfolios.id,
  section: portfolios.section,
  name: portfolios.name,
  summary: portfolios.summary,
  technologies: portfolios.technologies,
  repositoryUrl: portfolios.repositoryUrl,
  demoUrl: portfolios.demoUrl,
  imageUrl: portfolios.imageUrl,
  displayOrder: portfolios.displayOrder,
};

/** Keeps the projects of both sections in D1. */
export const createPortfolioRepository = (database: DrizzleD1Database): PortfolioRepository => ({
  list: (section) =>
    database
      .select(columns)
      .from(portfolios)
      .where(section && eq(portfolios.section, section))
      .orderBy(asc(portfolios.displayOrder), asc(portfolios.id))
      .all(),
  find: (id) => database.select(columns).from(portfolios).where(eq(portfolios.id, id)).get(),
  create: (input) => database.insert(portfolios).values(input).returning(columns).get(),
  update: (id, input) =>
    database.update(portfolios).set(input).where(eq(portfolios.id, id)).returning(columns).get(),
  remove: (id) => database.delete(portfolios).where(eq(portfolios.id, id)).returning(columns).get(),
  reorder: async (ids) => {
    const [first, ...others] = ids.map((id, index) =>
      database
        .update(portfolios)
        .set({ displayOrder: index + 1 })
        .where(eq(portfolios.id, id)),
    );
    if (first !== undefined) {
      await database.batch([first, ...others]);
    }
  },
});
