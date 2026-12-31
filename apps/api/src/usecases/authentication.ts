import { normalizeEmail } from "@profile-hub/utils";

import { ApplicationError } from "../errors/application-error";
import { isPasswordKeyOf } from "./password-hash";

const minute = 60_000;
export const signInLimits = { attempts: 5, period: 15 * minute } as const;
/** A session ends when it is not refreshed for an hour, and after a day in any case. */
export const sessionLimits = { idle: 60 * minute, total: 24 * 60 * minute } as const;

export type Administrator = Readonly<{ id: number; email: string }>;
export type Session = Readonly<{
  id: string;
  administratorId: number;
  startedAt: number;
  expiresAt: number;
}>;

export type AuthenticationRepository = Readonly<{
  /** Counts one more attempt and tells how many there were in the current period. */
  countAttempt: (address: string, now: number, endsAt: number) => Promise<number>;
  forgetAttempts: (address: string, now: number) => Promise<void>;
  findByEmail: (
    email: string,
  ) => Promise<(Administrator & Readonly<{ passwordHash: string }>) | undefined>;
  /** Finds nobody when the session was revoked. */
  findBySession: (session: Session) => Promise<Administrator | undefined>;
  revoke: (id: string, now: number, expiresAt: number) => Promise<void>;
}>;

export type Credentials = Readonly<{ email: string; passwordKey: string }>;

// Compared when the address is unknown, so that the answer takes as long as for a known one.
const hashOfNobody = `${"0".repeat(32)}.${"0".repeat(64)}`;

const extend = (session: Omit<Session, "expiresAt">): Session => ({
  ...session,
  expiresAt: Math.min(Date.now() + sessionLimits.idle, session.startedAt + sessionLimits.total),
});

/** Checks the credentials of the administrator and starts a session. */
export const signIn = async (
  repository: AuthenticationRepository,
  { email, passwordKey }: Credentials,
  address: string,
) => {
  const now = Date.now();
  // Counted before the check, so that parallel attempts cannot pass the limit together.
  const attempts = await repository.countAttempt(address, now, now + signInLimits.period);
  if (attempts > signInLimits.attempts) {
    throw new ApplicationError(
      "too_many_attempts",
      "There were too many attempts. Try again in 15 minutes.",
    );
  }
  const found = await repository.findByEmail(normalizeEmail(email));
  const isCorrect = await isPasswordKeyOf(passwordKey, found?.passwordHash ?? hashOfNobody);
  if (found === undefined || !isCorrect) {
    throw new ApplicationError("sign_in_failed", "The email address or the password is wrong.");
  }
  await repository.forgetAttempts(address, now);
  return {
    administrator: { id: found.id, email: found.email },
    session: extend({ id: crypto.randomUUID(), administratorId: found.id, startedAt: now }),
  };
};

/** Finds the administrator of a session that is still valid. */
export const authenticate = async (
  repository: AuthenticationRepository,
  session: Session | undefined,
) => {
  const unauthenticated = new ApplicationError("unauthenticated", "Sign in first.");
  if (session === undefined) {
    throw unauthenticated;
  }
  const administrator = await repository.findBySession(session);
  if (administrator === undefined) {
    throw unauthenticated;
  }
  return { administrator, session };
};

/** Lets a session last longer, but not beyond its total length. */
export const refreshSession = (session: Session) => extend(session);

/** Ends a session, with every token that was ever issued for it. */
export const signOut = (repository: AuthenticationRepository, { id, startedAt }: Session) =>
  repository.revoke(id, Date.now(), startedAt + sessionLimits.total);
