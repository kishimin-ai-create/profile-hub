import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { describeRoute } from "hono-openapi";
import { z } from "zod";

import { type ApplicationEnvironment } from "../environment";
import { clientAddressOf } from "../middleware/client-address";
import { type SessionCookie } from "../middleware/session-cookie";
import { validate } from "../middleware/validate";
import {
  type Administrator,
  authenticate,
  type AuthenticationRepository,
  signIn,
  signOut,
} from "../usecases/authentication";
import { answer, failure, unauthenticated } from "./answers";

type Dependencies = Readonly<{ repository: AuthenticationRepository; cookie: SessionCookie }>;

const credentialsSchema = z.object({
  email: z.email().max(254),
  // 256 bits as base64url: the password that the browser stretched.
  passwordKey: z.string().regex(/^[\w-]{43}$/),
});
const administratorSchema = z.object({ email: z.string() }).meta({ ref: "Administrator" });

const administratorAnswer = answer("The administrator", administratorSchema);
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
        400: failure("The input is invalid"),
        401: failure("The email address or the password is wrong"),
        429: failure("Too many attempts"),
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
        responses: { 200: administratorAnswer, ...unauthenticated },
      }),
      (context) => context.json(present(context.get("administrator"))),
    )
    .post(
      "/refresh",
      describeRoute({
        operationId: "refreshSession",
        tags,
        summary: "Let the session last longer",
        responses: { 200: administratorAnswer, ...unauthenticated },
      }),
      async (context) => {
        await cookie.write(context, context.get("session"));
        return context.json(present(context.get("administrator")));
      },
    )
    .post(
      "/logout",
      describeRoute({
        operationId: "signOut",
        tags,
        summary: "End the session",
        responses: { 204: { description: "Signed out" }, ...unauthenticated },
      }),
      async (context) => {
        await signOut(repository, context.get("session"));
        cookie.clear(context);
        return context.body(null, 204);
      },
    );
