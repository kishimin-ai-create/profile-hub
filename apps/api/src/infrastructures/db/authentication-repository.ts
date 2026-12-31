import { and, eq, lte, notExists, or, sql } from "drizzle-orm";
import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type AuthenticationRepository } from "../../usecases/authentication";
import { revokedSessions, signInAttempts, users } from "./schema";

const administrator = { id: users.id, email: users.email };

/** Keeps what the authentication has to remember in D1. */
export const createAuthenticationRepository = (
  database: DrizzleD1Database,
): AuthenticationRepository => ({
  countAttempt: async (address, now, endsAt) => {
    const isOver = lte(signInAttempts.endsAt, new Date(now));
    const [attempts] = await database
      .insert(signInAttempts)
      .values({ address, count: 1, endsAt: new Date(endsAt) })
      .onConflictDoUpdate({
        target: signInAttempts.address,
        set: {
          count: sql`CASE WHEN ${isOver} THEN 1 ELSE ${signInAttempts.count} + 1 END`,
          endsAt: sql`CASE WHEN ${isOver} THEN ${endsAt} ELSE ${signInAttempts.endsAt} END`,
        },
      })
      .returning({ count: signInAttempts.count });
    return Number(attempts?.count);
  },
  forgetAttempts: async (address, now) => {
    await database
      .delete(signInAttempts)
      .where(or(eq(signInAttempts.address, address), lte(signInAttempts.endsAt, new Date(now))));
  },
  findByEmail: (email) =>
    database
      .select({ ...administrator, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email))
      .get(),
  findBySession: ({ id, administratorId }) =>
    database
      .select(administrator)
      .from(users)
      .where(
        and(
          eq(users.id, administratorId),
          notExists(database.select().from(revokedSessions).where(eq(revokedSessions.id, id))),
        ),
      )
      .get(),
  revoke: async (id, now, expiresAt) => {
    await database.batch([
      database.delete(revokedSessions).where(lte(revokedSessions.expiresAt, new Date(now))),
      database
        .insert(revokedSessions)
        .values({ id, expiresAt: new Date(expiresAt) })
        .onConflictDoNothing(),
    ]);
  },
});
