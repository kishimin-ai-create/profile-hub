import { Hono } from "hono";
import { describeRoute } from "hono-openapi";
import { z } from "zod";

import { type FavouriteRepository } from "../usecases/content";
import { answer } from "./answers";
import { collectionRoutes, wholeList } from "./collection";
import { displayOrder, id, requiredText, updatedAt, webAddress } from "./fields";

const inputSchema = z.object({
  name: requiredText(100),
  description: requiredText(1000),
  link: webAddress,
  displayOrder,
});
const publicFavouriteSchema = z
  .object({ id, name: z.string(), description: z.string(), link: z.string() })
  .meta({ ref: "PublicFavourite" });
const favouriteSchema = publicFavouriteSchema
  .extend({ displayOrder, updatedAt })
  .meta({ ref: "Favourite" });

/** What a visitor reads on the Hobby page. */
export const publicFavouriteRoutes = (repository: FavouriteRepository) =>
  new Hono().get(
    "/",
    describeRoute({
      operationId: "listPublicFavourites",
      tags: ["Public"],
      responses: {
        200: answer("The favourites in their order", z.array(publicFavouriteSchema)),
      },
    }),
    async (context) =>
      context.json(
        (await repository.list()).map((favourite) => publicFavouriteSchema.parse(favourite)),
      ),
  );

/** What the administrator does with the favourites. */
export const adminFavouriteRoutes = (repository: FavouriteRepository) =>
  collectionRoutes({
    names: { one: "Favourite", many: "Favourites" },
    repository,
    scope: wholeList,
    input: inputSchema,
    entry: favouriteSchema,
  });
