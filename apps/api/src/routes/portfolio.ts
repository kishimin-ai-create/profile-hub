import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import { z } from "zod";

import { validate } from "../middleware/validate";
import {
  deleteProject,
  getProject,
  type PortfolioRepository,
  type Project,
  reorderProjects,
  updateProject,
} from "../usecases/portfolio";
import { answer, invalidInput, notFound, unauthenticated } from "./answers";
import { displayOrder, idParameter, newOrder, requiredText, section, webAddress } from "./fields";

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
const orderSchema = z.object({ section, ids: newOrder });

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
  .extend({ displayOrder: z.int() })
  .meta({ ref: "Project" });

// Zod leaves out every field that the schema does not name.
const present = (project: Project) => publicProjectSchema.parse(project);

/** What a visitor reads: the projects of one section. */
export const publicPortfolioRoutes = (repository: PortfolioRepository) =>
  new Hono().get(
    "/",
    describeRoute({
      operationId: "listPublicProjects",
      tags: ["Public"],
      summary: "The projects of one section",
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

const tags = ["Portfolio"];
const projectAnswer = answer("The project", projectSchema);

/** What the administrator does with the projects of both sections. */
export const adminPortfolioRoutes = (repository: PortfolioRepository) =>
  new Hono()
    .get(
      "/",
      describeRoute({
        operationId: "listProjects",
        tags,
        summary: "The projects of both sections or of one",
        responses: {
          200: answer("The projects", z.array(projectSchema)),
          ...invalidInput,
          ...unauthenticated,
        },
      }),
      validate("query", z.object({ section: section.optional() })),
      async (context) => context.json(await repository.list(context.req.valid("query").section)),
    )
    .post(
      "/",
      describeRoute({
        operationId: "createProject",
        tags,
        summary: "Add a project",
        responses: { 201: projectAnswer, ...invalidInput, ...unauthenticated },
      }),
      validate("json", inputSchema),
      async (context) => context.json(await repository.create(context.req.valid("json")), 201),
    )
    .patch(
      "/order",
      describeRoute({
        operationId: "reorderProjects",
        tags,
        summary: "Put the projects of one section in a new order",
        responses: { 204: { description: "Reordered" }, ...invalidInput, ...unauthenticated },
      }),
      validate("json", orderSchema),
      async (context) => {
        const { section: target, ids } = context.req.valid("json");
        await reorderProjects(repository, target, ids);
        return context.body(null, 204);
      },
    )
    .get(
      "/:id",
      describeRoute({
        operationId: "getProject",
        tags,
        summary: "One project",
        responses: { 200: projectAnswer, ...invalidInput, ...unauthenticated, ...notFound },
      }),
      validate("param", idParameter),
      async (context) => context.json(await getProject(repository, context.req.valid("param").id)),
    )
    .put(
      "/:id",
      describeRoute({
        operationId: "updateProject",
        tags,
        summary: "Replace a project",
        responses: { 200: projectAnswer, ...invalidInput, ...unauthenticated, ...notFound },
      }),
      validate("param", idParameter),
      validate("json", inputSchema),
      async (context) =>
        context.json(
          await updateProject(repository, context.req.valid("param").id, context.req.valid("json")),
        ),
    )
    // A method named `delete` looks like a query without `where` to the lint rule of Drizzle.
    .on(
      "DELETE",
      "/:id",
      describeRoute({
        operationId: "deleteProject",
        tags,
        summary: "Delete a project for good",
        responses: {
          204: { description: "Deleted" },
          ...invalidInput,
          ...unauthenticated,
          ...notFound,
        },
      }),
      validate("param", idParameter),
      async (context) => {
        await deleteProject(repository, context.req.valid("param").id);
        return context.body(null, 204);
      },
    );
