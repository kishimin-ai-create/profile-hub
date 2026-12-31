import { type AnyD1Database, drizzle } from "drizzle-orm/d1";
import { getPlatformProxy, type GetPlatformProxyOptions } from "wrangler";

// Wrangler would otherwise ask Cloudflare for the location of this machine.
process.env["CLOUDFLARE_CF_FETCH_ENABLED"] = "false";

/** Opens the local D1 database that `wrangler.jsonc` describes. */
export const openLocalDatabase = async (options: GetPlatformProxyOptions = {}) => {
  const { env, dispose } = await getPlatformProxy<{ DB: AnyD1Database }>({
    ...options,
    remoteBindings: false,
  });
  return { database: drizzle(env.DB), close: dispose };
};
