import { type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { sign, verify } from "hono/jwt";
import { z } from "zod";

import { type Settings } from "../settings";
import { expiryOf, type Session } from "../usecases/authentication";

const algorithm = "HS256";

const claimsSchema = z
  .object({ sid: z.string(), sub: z.coerce.number(), start: z.number() })
  .transform(({ sid, sub, start }): Session => ({
    id: sid,
    administratorId: sub,
    startedAt: start,
  }));

/** The session as a signed token in a cookie that no script can read. */
export const createSessionCookie = ({ jwtSecret, isAdminWebSecure }: Settings) => {
  // Safari takes a `Secure` cookie only over HTTPS, so development over HTTP goes without.
  const options = {
    httpOnly: true,
    path: "/",
    sameSite: "Strict",
    secure: isAdminWebSecure,
  } as const;
  // Browsers take a cookie with this prefix only from the site itself, never from a sibling.
  const name = isAdminWebSecure ? "__Host-session" : "session";

  return {
    /** Starts or extends the time until the session ends. */
    write: async (context: Context, session: Session) => {
      const { id, administratorId, startedAt } = session;
      const expiresAt = expiryOf(session);
      const exp = Math.floor(expiresAt / 1000);
      const claims = { sid: id, sub: String(administratorId), start: startedAt, exp };
      const token = await sign(claims, jwtSecret, algorithm);
      setCookie(context, name, token, { ...options, expires: new Date(expiresAt) });
    },
    read: async (context: Context): Promise<Session | undefined> => {
      const token = getCookie(context, name) ?? "";
      const claims = await verify(token, jwtSecret, algorithm).catch(() => undefined);
      return claimsSchema.safeParse(claims).data;
    },
    clear: (context: Context) => {
      deleteCookie(context, name, options);
    },
  };
};

export type SessionCookie = ReturnType<typeof createSessionCookie>;
