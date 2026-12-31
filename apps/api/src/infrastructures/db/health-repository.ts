import { sql } from "drizzle-orm";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type HealthRepository } from "../../usecases/check-health";

/** Asks the database for the smallest possible answer. */
export const createHealthRepository = (database: DrizzleD1Database): HealthRepository => ({
  reachDatabase: async () => {
    await database.run(sql`SELECT 1`);
  },
});
