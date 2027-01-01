import { http, HttpResponse } from "msw";
import type { Favourite, Link, Project, Skill } from "@/models";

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

export const aSkill = (skill: Partial<Skill> & Pick<Skill, "id">): Skill => ({
  name: `Skill ${skill.id}`,
  displayOrder: skill.id,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...skill,
});

export const aLink = (link: Partial<Link> & Pick<Link, "id">): Link => ({
  section: "engineering",
  kind: "github",
  url: `https://example.com/${link.id}`,
  displayOrder: link.id,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...link,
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
    http.post(`*/api/admin/${path}`, async ({ request }) => {
      const entry = { ...((await request.json()) as Entry), id: 100 + state.entries.length };
      state.entries = [...state.entries, entry];
      return HttpResponse.json(entry, { status: 201 });
    }),
    http.put(`*/api/admin/${path}/:id`, async ({ params, request }) => {
      const input = (await request.json()) as Entry;
      state.entries = state.entries.map((entry) =>
        String(entry.id) === params["id"] ? { ...entry, ...input } : entry,
      );
      return HttpResponse.json(input);
    }),
    http.delete(`*/api/admin/${path}/:id`, ({ params }) => {
      state.entries = state.entries.filter(({ id }) => String(id) !== params["id"]);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
  return { state, handlers };
};
