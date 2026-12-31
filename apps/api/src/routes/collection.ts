import { type Section } from "@profile-hub/types";
import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import { z } from "zod";

import { validate } from "../middleware/validate";
import {
  type CollectionRepository,
  deleteEntry,
  reorderEntries,
  updateEntry,
} from "../usecases/collection";
import { answer, invalidInput, notFound, unauthenticated } from "./answers";
import { idParameter, newOrder, section } from "./fields";

type Scope = Readonly<{
  query: z.ZodType<{ section?: Section | undefined }>;
  order: z.ZodType<{ ids: number[]; section?: Section | undefined }>;
}>;

/** The entries form one list. */
export const wholeList: Scope = {
  query: z.object({}),
  order: z.object({ ids: newOrder }),
};
/** Each section has a list of its own. */
export const listOfSection: Scope = {
  query: z.object({ section: section.optional() }),
  order: z.object({ section, ids: newOrder }),
};

type Options<Input, Entry extends Input & Readonly<{ id: number }>> = Readonly<{
  /** The names in the OpenAPI document, such as `Skill` and `Skills`. */
  names: Readonly<{ one: string; many: string }>;
  repository: CollectionRepository<Input, Entry>;
  scope: Scope;
  input: z.ZodType<Input>;
  entry: z.ZodType;
}>;

/** What the administrator does with every list: read, add, change, delete and reorder. */
export const collectionRoutes = <Input, Entry extends Input & Readonly<{ id: number }>>({
  names,
  repository,
  scope,
  input,
  entry,
}: Options<Input, Entry>) => {
  const tags = [names.many];
  return (
    new Hono()
      .get(
        "/",
        describeRoute({
          operationId: `list${names.many}`,
          tags,
          responses: {
            200: answer("The entries in their order", z.array(entry)),
            ...invalidInput,
            ...unauthenticated,
          },
        }),
        validate("query", scope.query),
        async (context) => context.json(await repository.list(context.req.valid("query").section)),
      )
      .post(
        "/",
        describeRoute({
          operationId: `create${names.one}`,
          tags,
          responses: {
            201: answer("The new entry", entry),
            ...invalidInput,
            ...unauthenticated,
          },
        }),
        validate("json", input),
        async (context) => context.json(await repository.create(context.req.valid("json")), 201),
      )
      .patch(
        "/order",
        describeRoute({
          operationId: `reorder${names.many}`,
          tags,
          responses: { 204: { description: "Reordered" }, ...invalidInput, ...unauthenticated },
        }),
        validate("json", scope.order),
        async (context) => {
          await reorderEntries(repository, context.req.valid("json"));
          return context.body(null, 204);
        },
      )
      .put(
        "/:id",
        describeRoute({
          operationId: `update${names.one}`,
          tags,
          responses: {
            200: answer("The changed entry", entry),
            ...invalidInput,
            ...unauthenticated,
            ...notFound,
          },
        }),
        validate("param", idParameter),
        validate("json", input),
        async (context) => {
          const { id } = context.req.valid("param");
          return context.json(await updateEntry(repository, id, context.req.valid("json")));
        },
      )
      // A method named `delete` looks like a query without `where` to the lint rule of Drizzle.
      .on(
        "DELETE",
        "/:id",
        describeRoute({
          operationId: `delete${names.one}`,
          tags,
          responses: {
            204: { description: "Deleted" },
            ...invalidInput,
            ...unauthenticated,
            ...notFound,
          },
        }),
        validate("param", idParameter),
        async (context) => {
          await deleteEntry(repository, context.req.valid("param").id);
          return context.body(null, 204);
        },
      )
  );
};
