import { join } from "node:path";

import { migrate } from "drizzle-orm/d1/migrator";

import { openLocalDatabase } from "../infrastructures/db/local-database";

const migrationsFolder = join(import.meta.dirname, "../../drizzle");

/** Opens a D1 database in memory that has every table and no content. */
export const openTestDatabase = async () => {
  const local = await openLocalDatabase({ persist: false });
  await migrate(local.database, { migrationsFolder });
  return local;
};
