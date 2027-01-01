import { http, HttpResponse } from "msw";
import type { Favourite, Project } from "@/models";

export const aProject = (project: Partial<Project> & Pick<Project, "id">): Project => ({
  section: "engineering",
  name: `Project ${project.id}`,
  summary: "Invented.",
  technologies: ["TypeScript", "Hono"],
  repositoryUrl: null,
  demoUrl: null,
  imageUrl: null,
  displayOrder: project.id,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...project,
});

export const aFavourite = (favourite: Partial<Favourite> & Pick<Favourite, "id">): Favourite => ({
  name: `Favourite ${favourite.id}`,
  description: "Invented.",
  link: `https://example.com/${favourite.id}`,
  displayOrder: favourite.id,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...favourite,
});

/** The answers of the API for one list. It keeps what the console changes, and every order. */
export const fakeCollection = <Entry extends { id: number }>(path: string, initial: Entry[]) => {
  const state = { entries: initial, orders: [] as unknown[] };
  const handlers = [
    http.get(`*/api/admin/${path}`, () => HttpResponse.json(state.entries)),
    http.patch(`*/api/admin/${path}/order`, async ({ request }) => {
      const order = (await request.json()) as { ids: number[] };
      state.orders.push(order);
      const named = order.ids.flatMap((id) => state.entries.filter((entry) => entry.id === id));
      state.entries = [...state.entries.filter((entry) => !named.includes(entry)), ...named];
      return new HttpResponse(null, { status: 204 });
    }),
    http.delete(`*/api/admin/${path}/:id`, ({ params }) => {
      state.entries = state.entries.filter(({ id }) => String(id) !== params["id"]);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
  return { state, handlers };
};
