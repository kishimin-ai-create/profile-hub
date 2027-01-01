import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  setSystemTime,
  test,
} from "bun:test";
import { sql } from "drizzle-orm";

import { portfolios } from "../infrastructures/db/schema";
import { startTestApi, type TestApi } from "../tests/test-api";

const noAddresses = { repositoryUrl: null, demoUrl: null, imageUrl: null };
const texts = {
  section: "engineering",
  name: "Sample Board",
  summary: "Shows invented tasks.",
  technologies: ["TypeScript", "Hono"],
};
const visible = {
  ...texts,
  repositoryUrl: "https://example.com/code",
  demoUrl: "https://example.com/demo",
  imageUrl: "https://example.com/image.png",
};
const project = { ...visible, displayOrder: 1 };

const aTime = expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/);

let api: TestApi;

beforeAll(async () => {
  api = await startTestApi();
});
beforeEach(async () => {
  await api.database.delete(portfolios).where(sql`true`);
});
afterEach(() => {
  setSystemTime();
});
afterAll(async () => {
  await api.close();
});

const add = async (changes: object = {}) => {
  const response = await api.administrator("POST", "/api/admin/portfolio", {
    ...project,
    ...changes,
  });
  return (await response.json()) as { id: number };
};
const namesIn = async (section: string) => {
  const response = await api.visitor("GET", `/api/public/portfolio?section=${section}`);
  return ((await response.json()) as { name: string }[]).map(({ name }) => name);
};

describe("a visitor", () => {
  test("reads the projects of one section, without anything that is not public", async () => {
    const { id } = await add();
    await add({ section: "hobby" });

    const response = await api.visitor("GET", "/api/public/portfolio?section=engineering");

    expect(await response.json()).toEqual([{ id, ...visible }]);
  });

  test.each(["", "?section=both", "?section="])(
    "gets an error for the section %p",
    async (query) => {
      const response = await api.visitor("GET", `/api/public/portfolio${query}`);

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ error: { fields: [{ field: "section" }] } });
    },
  );
});

describe.each(["engineering", "hobby"])("the administrator, in the section %s", (section) => {
  test("adds, changes and deletes a project", async () => {
    const { id } = await add({ section });
    const path = `/api/admin/portfolio/${id}`;

    const added = await namesIn(section);
    const changed = { ...project, ...noAddresses, section, name: "New name", displayOrder: 7 };
    const update = await api.administrator("PUT", path, changed);
    const afterUpdate = await namesIn(section);
    const read = await api.administrator("GET", path);
    const deletion = await api.administrator("DELETE", path);

    expect(added).toEqual(["Sample Board"]);
    expect(await update.json()).toEqual({ id, ...changed, updatedAt: aTime });
    expect(afterUpdate).toEqual(["New name"]);
    expect(await read.json()).toEqual({ id, ...changed, updatedAt: aTime });
    expect(deletion.status).toBe(204);
    expect(await namesIn(section)).toEqual([]);
  });

  test("puts the projects in a new order and leaves the other section alone", async () => {
    const other = ["engineering", "hobby"].find((name) => name !== section);
    await add({ section: other, name: "Other 2", displayOrder: 2 });
    await add({ section: other, name: "Other 1", displayOrder: 1 });
    const first = await add({ section, name: "A", displayOrder: 1 });
    const second = await add({ section, name: "B", displayOrder: 2 });
    const third = await add({ section, name: "C", displayOrder: 3 });

    const ids = [third.id, first.id, second.id];
    const response = await api.administrator("PATCH", "/api/admin/portfolio/order", {
      section,
      ids,
    });

    expect(response.status).toBe(204);
    expect(await namesIn(section)).toEqual(["C", "A", "B"]);
    expect(await namesIn(String(other))).toEqual(["Other 1", "Other 2"]);
  });
});

describe("the administrator", () => {
  test("lists the projects of both sections or of one", async () => {
    const engineering = await add();
    const hobby = await add({ section: "hobby" });

    const all = await api.administrator("GET", "/api/admin/portfolio");
    const some = await api.administrator("GET", "/api/admin/portfolio?section=hobby");

    expect(await all.json()).toEqual([
      expect.objectContaining({ id: engineering.id }),
      expect.objectContaining({ id: hobby.id }),
    ]);
    expect(await some.json()).toEqual([
      { ...project, id: hobby.id, section: "hobby", updatedAt: aTime },
    ]);
  });

  test("may leave the addresses out", async () => {
    const response = await api.administrator("POST", "/api/admin/portfolio", {
      ...texts,
      displayOrder: 1,
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject(noAddresses);
  });

  test("cannot order a section with a project of the other one", async () => {
    const { id } = await add({ section: "hobby" });
    await add();

    const response = await api.administrator("PATCH", "/api/admin/portfolio/order", {
      section: "engineering",
      ids: [id],
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { fields: [{ field: "ids" }] } });
  });

  test("cannot change a project to something invalid", async () => {
    const { id } = await add();

    const response = await api.administrator("PUT", `/api/admin/portfolio/${id}`, {
      ...project,
      name: "",
      demoUrl: "javascript:alert(1)",
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { fields: [{ field: "name" }, { field: "demoUrl" }] },
    });
    expect(await namesIn("engineering")).toEqual(["Sample Board"]);
  });

  test("cannot order the projects of both sections as one list", async () => {
    const { id } = await add();

    const response = await api.administrator("PATCH", "/api/admin/portfolio/order", { ids: [id] });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { fields: [{ field: "section" }] } });
  });

  test("does not count a project as changed because it moved", async () => {
    const { id } = await add();
    const before = await api.administrator("GET", `/api/admin/portfolio/${id}`);
    setSystemTime(Date.now() + 60_000);

    const order = { section: "engineering", ids: [id] };
    await api.administrator("PATCH", "/api/admin/portfolio/order", order);
    const after = await api.administrator("GET", `/api/admin/portfolio/${id}`);

    const { updatedAt } = (await before.json()) as { updatedAt: string };
    expect(await after.json()).toMatchObject({ updatedAt });
  });

  test("may order a section without projects", async () => {
    const body = { section: "hobby", ids: [] };

    const response = await api.administrator("PATCH", "/api/admin/portfolio/order", body);

    expect(response.status).toBe(204);
  });

  test.each([
    ["GET", undefined],
    ["PUT", project],
    ["DELETE", undefined],
  ])("learns that a project does not exist, for %s", async (method, body) => {
    const response = await api.administrator(method, "/api/admin/portfolio/999", body);

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: "not_found" } });
  });

  test.each([
    ["section", undefined],
    ["name", " "],
    ["name", "a".repeat(101)],
    ["summary", undefined],
    ["summary", "a".repeat(1001)],
    ["technologies", []],
    ["technologies", Array.from({ length: 51 }, () => "a")],
    ["technologies.0", ["a".repeat(51)]],
    ["repositoryUrl", "javascript:alert(1)"],
    ["demoUrl", "javascript:alert(1)"],
    ["imageUrl", "data:text/html,a"],
  ])("cannot save a project with a wrong %s", async (field, value) => {
    const [name = ""] = field.split(".");

    const response = await api.administrator("POST", "/api/admin/portfolio", {
      ...project,
      [name]: value,
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { fields: [{ field }] } });
    expect(await api.database.select().from(portfolios)).toEqual([]);
  });
});

test.each([
  ["GET", ""],
  ["POST", ""],
  ["PATCH", "/order"],
  ["GET", "/:id"],
  ["PUT", "/:id"],
  ["DELETE", "/:id"],
])("nobody can %s /api/admin/portfolio%s without signing in", async (method, path) => {
  const { id } = await add();
  const before = await api.database.select().from(portfolios);

  const response = await api.visitor(
    method,
    `/api/admin/portfolio${path.replace(":id", String(id))}`,
  );

  expect(response.status).toBe(401);
  expect(await api.database.select().from(portfolios)).toEqual(before);
});
