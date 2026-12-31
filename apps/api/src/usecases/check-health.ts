export type HealthRepository = Readonly<{ reachDatabase: () => Promise<void> }>;

/** The API is healthy when it can reach its database. Otherwise the check fails. */
export const checkHealth = async ({ reachDatabase }: HealthRepository) => {
  await reachDatabase();
  return { status: "healthy" as const };
};
