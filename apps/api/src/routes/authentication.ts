import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { describeRoute, resolver } from "hono-openapi";
import { z } from "zod";

import { type ApplicationEnvironment } from "../environment";
import { errorSchema } from "../errors/error-response";
import { clientAddressOf } from "../middleware/client-address";
import { type SessionCookie } from "../middleware/session-cookie";
import { validate } from "../middleware/validate";
import {
  type Administrator,
  authenticate,
  type AuthenticationRepository,
  refreshSession,
  signIn,
  signOut,
} from "../usecases/authentication";

type Dependencies = Readonly<{ repository: AuthenticationRepository; cookie: SessionCookie }>;

const credentialsSchema = z.object({
  email: z.string().trim().pipe(z.email().max(254)),
  // 256 bits as base64url: the password that the browser stretched.
  passwordKey: z.string().regex(/^[\w-]{43}$/),
});
const administratorSchema = z.object({ email: z.string() }).meta({ ref: "Administrator" });

const answer = (description: string, schema: z.ZodType) => ({
  description,
  content: { "application/json": { schema: resolver(schema) } },
});
const administratorAnswer = answer("The administrator", administratorSchema);
const unauthenticatedAnswer = answer("Not signed in", errorSchema);
const tags = ["Authentication"];

const present = ({ email }: Administrator): z.infer<typeof administratorSchema> => ({ email });

/** Lets only the administrator pass. */
export const requireAdministrator = ({ repository, cookie }: Dependencies) =>
  createMiddleware<ApplicationEnvironment>(async (context, next) => {
    const { administrator, session } = await authenticate(repository, await cookie.read(context));
    context.set("administrator", administrator);
    context.set("session", session);
    await next();
  });

/** The only route of the admin space that works without a session. */
export const signInRoutes = ({ repository, cookie }: Dependencies) =>
  new Hono().post(
    "/login",
    describeRoute({
      operationId: "signIn",
      tags,
      summary: "Sign in",
      responses: {
        200: administratorAnswer,
        400: answer("The input is invalid", errorSchema),
        401: answer("The email address or the password is wrong", errorSchema),
        429: answer("Too many attempts", errorSchema),
      },
    }),
    validate("json", credentialsSchema),
    async (context) => {
      const { administrator, session } = await signIn(
        repository,
        context.req.valid("json"),
        clientAddressOf(context.req.header("CF-Connecting-IP")),
      );
      await cookie.write(context, session);
      return context.json(present(administrator));
    },
  );

/** What an administrator can do with the own session. */
export const sessionRoutes = ({ repository, cookie }: Dependencies) =>
  new Hono<ApplicationEnvironment>()
    .get(
      "/me",
      describeRoute({
        operationId: "getCurrentAdministrator",
        tags,
        summary: "Who is signed in",
        responses: { 200: administratorAnswer, 401: unauthenticatedAnswer },
      }),
      (context) => context.json(present(context.get("administrator"))),
    )
    .post(
      "/refresh",
      describeRoute({
        operationId: "refreshSession",
        tags,
        summary: "Let the session last longer",
        responses: { 200: administratorAnswer, 401: unauthenticatedAnswer },
      }),
      async (context) => {
        await cookie.write(context, refreshSession(context.get("session")));
        return context.json(present(context.get("administrator")));
      },
    )
    .post(
      "/logout",
      describeRoute({
        operationId: "signOut",
        tags,
        summary: "End the session",
        responses: { 204: { description: "Signed out" }, 401: unauthenticatedAnswer },
      }),
      async (context) => {
        await signOut(repository, context.get("session"));
        cookie.clear(context);
        return context.body(null, 204);
      },
    );
