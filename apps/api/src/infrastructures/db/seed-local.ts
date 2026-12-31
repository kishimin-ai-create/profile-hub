import { openLocalDatabase } from "./local-database";
import { seed } from "./seed";

const { database, close } = await openLocalDatabase();
await seed(database);
await close();
