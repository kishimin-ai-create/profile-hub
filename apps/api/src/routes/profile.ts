import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import { z } from "zod";

import { validate } from "../middleware/validate";
import {
  linkKinds,
  type LinkRepository,
  type ProfileRepository,
  type SkillRepository,
} from "../usecases/content";
import { readPublicProfile } from "../usecases/read-profile";
import { answer, invalidInput, unauthenticated } from "./answers";
import { collectionRoutes, listOfSection, wholeList } from "./collection";
import {
  displayOrder,
  id,
  linkAddress,
  requiredText,
  section,
  updatedAt,
  webAddress,
} from "./fields";

const kind = z.enum(linkKinds);

const profileInputSchema = z.object({
  name: requiredText(100),
  title: requiredText(100),
  bio: requiredText(5000),
  avatar: webAddress,
});
const skillInputSchema = z.object({ name: requiredText(50), displayOrder });
const linkInputSchema = z
  .object({ section, kind, url: linkAddress, displayOrder })
  .refine((link) => link.kind === "email" || !link.url.startsWith("mailto:"), {
    path: ["url"],
    message: "Only the email link may lead to an email address.",
  });

const profileSchema = z
  .object({ name: z.string(), title: z.string(), bio: z.string(), avatar: z.string() })
  .meta({ ref: "Profile" });
const publicSkillSchema = z.object({ id, name: z.string() }).meta({ ref: "PublicSkill" });
const skillSchema = publicSkillSchema.extend({ displayOrder, updatedAt }).meta({ ref: "Skill" });
const publicLinkSchema = z.object({ id, kind, url: z.string() }).meta({ ref: "PublicLink" });
const linkSchema = publicLinkSchema
  .extend({ section, displayOrder, updatedAt })
  .meta({ ref: "Link" });

const savedProfileSchema = profileSchema.nullable();
const publicProfileSchema = z
  .object({
    profile: savedProfileSchema,
    skills: z.array(publicSkillSchema),
    links: z.object({ engineering: z.array(publicLinkSchema), hobby: z.array(publicLinkSchema) }),
  })
  .meta({ ref: "PublicProfile" });

/** What a visitor reads about the person. */
export const publicProfileRoutes = (repositories: Parameters<typeof readPublicProfile>[0]) =>
  new Hono().get(
    "/",
    describeRoute({
      operationId: "getPublicProfile",
      tags: ["Public"],
      responses: { 200: answer("The profile, the skills and the links", publicProfileSchema) },
    }),
    async (context) =>
      context.json(publicProfileSchema.parse(await readPublicProfile(repositories))),
  );

const tags = ["Profile"];

/** What the administrator does with the self-introduction. */
export const adminProfileRoutes = (repository: ProfileRepository) =>
  new Hono()
    .get(
      "/",
      describeRoute({
        operationId: "getProfile",
        tags,
        responses: {
          200: answer("The profile, or null until it is saved once", savedProfileSchema),
          ...unauthenticated,
        },
      }),
      async (context) => context.json((await repository.read()) ?? null),
    )
    .put(
      "/",
      describeRoute({
        operationId: "saveProfile",
        tags,
        responses: {
          200: answer("The saved profile", profileSchema),
          ...invalidInput,
          ...unauthenticated,
        },
      }),
      validate("json", profileInputSchema),
      async (context) => context.json(await repository.save(context.req.valid("json"))),
    );

/** What the administrator does with the technical stack. */
export const adminSkillRoutes = (repository: SkillRepository) =>
  collectionRoutes({
    names: { one: "Skill", many: "Skills" },
    repository,
    scope: wholeList,
    input: skillInputSchema,
    entry: skillSchema,
  });

/** What the administrator does with the contact links of both sections. */
export const adminLinkRoutes = (repository: LinkRepository) =>
  collectionRoutes({
    names: { one: "Link", many: "Links" },
    repository,
    scope: listOfSection,
    input: linkInputSchema,
    entry: linkSchema,
  });
