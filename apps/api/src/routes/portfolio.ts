import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import { z } from "zod";

import { validate } from "../middleware/validate";
import { getEntry } from "../usecases/collection";
import { type PortfolioRepository } from "../usecases/content";
import { answer, invalidInput, notFound, unauthenticated } from "./answers";
import { collectionRoutes, listOfSection } from "./collection";
import { displayOrder, idParameter, requiredText, section, updatedAt, webAddress } from "./fields";

const optionalAddress = webAddress.nullable().default(null);
const inputSchema = z.object({
  section,
  name: requiredText(100),
  summary: requiredText(1000),
  technologies: z.array(requiredText(50)).min(1).max(50),
  repositoryUrl: optionalAddress,
  demoUrl: optionalAddress,
  imageUrl: optionalAddress,
  displayOrder,
});

const address = z.string().nullable();
const publicProjectSchema = z
  .object({
    id: z.int(),
    section,
    name: z.string(),
    summary: z.string(),
    technologies: z.array(z.string()),
    repositoryUrl: address,
    demoUrl: address,
    imageUrl: address,
  })
  .meta({ ref: "PublicProject" });
const projectSchema = publicProjectSchema
  .extend({ displayOrder: z.int(), updatedAt })
  .meta({ ref: "Project" });

// Zod leaves out every field that the schema does not name.
const present = (project: object) => publicProjectSchema.parse(project);

/** What a visitor reads: the projects of one section. */
export const publicPortfolioRoutes = (repository: PortfolioRepository) =>
  new Hono().get(
    "/",
    describeRoute({
      operationId: "listPublicProjects",
      tags: ["Public"],
      responses: {
        200: answer("The projects in the order of the administrator", z.array(publicProjectSchema)),
        ...invalidInput,
      },
    }),
    validate("query", z.object({ section })),
    async (context) => {
      const projects = await repository.list(context.req.valid("query").section);
      return context.json(projects.map(present));
    },
  );

/** What the administrator does with the projects of both sections. */
export const adminPortfolioRoutes = (repository: PortfolioRepository) =>
  collectionRoutes({
    names: { one: "Project", many: "Projects" },
    repository,
    scope: listOfSection,
    input: inputSchema,
    entry: projectSchema,
  }).get(
    "/:id",
    describeRoute({
      operationId: "getProject",
      tags: ["Projects"],
      responses: {
        200: answer("The project", projectSchema),
        ...invalidInput,
        ...unauthenticated,
        ...notFound,
      },
    }),
    validate("param", idParameter),
    async (context) => context.json(await getEntry(repository, context.req.valid("param").id)),
  );
