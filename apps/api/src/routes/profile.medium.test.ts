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

import { favourites, profiles, skills, socialLinks } from "../infrastructures/db/schema";
import { startTestApi, type TestApi } from "../tests/test-api";

const profile = {
  name: "Hanako Sample",
  title: "Engineer",
  bio: "An invented person.",
  avatar: "https://example.com/avatar.png",
};
const skill = { name: "TypeScript", displayOrder: 1 };
const link = {
  section: "engineering",
  kind: "github",
  url: "https://example.com/code",
  displayOrder: 1,
};
const visibleFavourite = {
  name: "Night walks",
  description: "Quiet streets.",
  link: "https://example.com/walks",
};
const favourite = { ...visibleFavourite, displayOrder: 1 };
const nothing = { profile: null, skills: [], links: { engineering: [], hobby: [] } };

const aTime = expect.any(String);

let api: TestApi;

beforeAll(async () => {
  api = await startTestApi();
});
beforeEach(async () => {
  await api.database.batch([
    api.database.delete(profiles).where(sql`true`),
    api.database.delete(skills).where(sql`true`),
    api.database.delete(socialLinks).where(sql`true`),
    api.database.delete(favourites).where(sql`true`),
  ]);
});
afterEach(() => {
  setSystemTime();
});
afterAll(async () => {
  await api.close();
});

const add = async (resource: string, entry: object) => {
  const response = await api.administrator("POST", `/api/admin/${resource}`, entry);
  return (await response.json()) as { id: number };
};
const read = async (path: string) => (await api.visitor("GET", `/api/public/${path}`)).json();

describe("a visitor", () => {
  test("reads the profile, the skills, and the links of each section apart", async () => {
    await api.administrator("PUT", "/api/admin/profile", profile);
    const { id: skillId } = await add("skills", skill);
    const { id: codeId } = await add("links", link);
    const hobbyLink = { kind: "x", url: "https://example.com/x" };
    const { id: hobbyId } = await add("links", { ...hobbyLink, section: "hobby", displayOrder: 1 });

    expect(await read("profile")).toEqual({
      profile,
      skills: [{ id: skillId, name: "TypeScript" }],
      links: {
        engineering: [{ id: codeId, kind: "github", url: "https://example.com/code" }],
        hobby: [{ id: hobbyId, ...hobbyLink }],
      },
    });
  });

  test("gets an empty answer before anything is registered", async () => {
    expect(await read("profile")).toEqual(nothing);
    expect(await read("favourites")).toEqual([]);
  });

  test("reads the favourites, each with its link", async () => {
    const { id } = await add("favourites", favourite);

    expect(await read("favourites")).toEqual([{ id, ...visibleFavourite }]);
  });
});

describe("the profile", () => {
  test("can be saved again and again, and there is only one", async () => {
    const before = await api.administrator("GET", "/api/admin/profile");
    await api.administrator("PUT", "/api/admin/profile", profile);
    const changed = { ...profile, bio: "A new introduction." };
    const saved = await api.administrator("PUT", "/api/admin/profile", changed);
    const after = await api.administrator("GET", "/api/admin/profile");

    expect(await before.json()).toBeNull();
    expect(await saved.json()).toEqual(changed);
    expect(await after.json()).toEqual(changed);
    expect(await read("profile")).toEqual({ ...nothing, profile: changed });
  });

  test("records when it was changed", async () => {
    await api.administrator("PUT", "/api/admin/profile", profile);
    await api.database
      .update(profiles)
      .set({ updatedAt: new Date(0) })
      .where(sql`true`);

    await api.administrator("PUT", "/api/admin/profile", profile);
    const [saved] = await api.database.select().from(profiles);

    expect(Number(saved?.updatedAt)).toBeGreaterThan(0);
  });
});

type Lists = { skills: unknown; links: { engineering: unknown } };
const readSkills = async () => ((await read("profile")) as Lists).skills;
const readLinks = async () => ((await read("profile")) as Lists).links.engineering;
const readFavourites = () => read("favourites");

describe.each([
  ["skills", skill, { name: "Hono" }, {}, readSkills],
  ["links", link, { url: "https://example.com/new" }, { section: "engineering" }, readLinks],
  ["favourites", favourite, { name: "Tea" }, {}, readFavourites],
])("the %s", (resource, entry, change, scope, readPublic) => {
  const path = `/api/admin/${resource}`;

  test("can be added, changed and deleted, and the public API follows", async () => {
    const { id } = await add(resource, entry);
    const changed = { ...entry, ...change };

    const update = await api.administrator("PUT", `${path}/${id}`, changed);
    const list = await api.administrator("GET", path);
    const afterUpdate = await readPublic();
    const deletion = await api.administrator("DELETE", `${path}/${id}`);

    expect(await update.json()).toEqual({ id, ...changed, updatedAt: aTime });
    expect(await list.json()).toEqual([{ id, ...changed, updatedAt: aTime }]);
    expect(afterUpdate).toEqual([expect.objectContaining({ id, ...change })]);
    expect(deletion.status).toBe(204);
    expect(await readPublic()).toEqual([]);
  });

  test("follow the order of the administrator", async () => {
    const last = await add(resource, { ...entry, displayOrder: 9 });
    const first = await add(resource, { ...entry, displayOrder: 3 });
    const before = await readPublic();

    const ids = [last.id, first.id];
    const response = await api.administrator("PATCH", `${path}/order`, { ...scope, ids });

    expect(before).toMatchObject([{ id: first.id }, { id: last.id }]);
    expect(response.status).toBe(204);
    expect(await readPublic()).toMatchObject([{ id: last.id }, { id: first.id }]);
  });

  test("do not count as changed because they moved", async () => {
    const { id } = await add(resource, entry);
    const before = await api.administrator("GET", path);
    setSystemTime(Date.now() + 60_000);

    await api.administrator("PATCH", `${path}/order`, { ...scope, ids: [id] });
    const after = await api.administrator("GET", path);

    const [{ updatedAt } = {}] = (await before.json()) as { updatedAt?: string }[];
    expect(await after.json()).toMatchObject([{ id, updatedAt }]);
  });

  test("cannot be read or changed without signing in", async () => {
    const { id } = await add(resource, entry);
    const before = await readPublic();

    const answers = await Promise.all([
      api.visitor("GET", path),
      api.visitor("POST", path, entry),
      api.visitor("PATCH", `${path}/order`, { ...scope, ids: [id] }),
      api.visitor("PUT", `${path}/${id}`, { ...entry, ...change }),
      api.visitor("DELETE", `${path}/${id}`),
    ]);

    expect(answers.map(({ status }) => status)).toEqual([401, 401, 401, 401, 401]);
    expect(await readPublic()).toEqual(before);
  });
});

test("the profile cannot be read in the admin space or changed without signing in", async () => {
  const reading = await api.visitor("GET", "/api/admin/profile");
  const saving = await api.visitor("PUT", "/api/admin/profile", profile);

  expect([reading.status, saving.status]).toEqual([401, 401]);
  expect(await read("profile")).toEqual(nothing);
});

test("reordering the links of one section leaves the other alone", async () => {
  const hobby = { ...link, section: "hobby", kind: "x" };
  await add("links", { ...hobby, url: "https://example.com/2", displayOrder: 2 });
  await add("links", { ...hobby, url: "https://example.com/1", displayOrder: 1 });
  const { id } = await add("links", link);

  await api.administrator("PATCH", "/api/admin/links/order", { section: "engineering", ids: [id] });

  expect(await read("profile")).toMatchObject({
    links: { hobby: [{ url: "https://example.com/1" }, { url: "https://example.com/2" }] },
  });
});

test("the list of links can be limited to one section", async () => {
  await add("links", link);
  const { id } = await add("links", { ...link, section: "hobby" });

  const response = await api.administrator("GET", "/api/admin/links?section=hobby");

  expect(await response.json()).toEqual([{ ...link, id, section: "hobby", updatedAt: aTime }]);
});

test("the email link leads to an email address", async () => {
  const email = { ...link, kind: "email", url: "mailto:hello@example.com" };

  const response = await api.administrator("POST", "/api/admin/links", email);

  expect(response.status).toBe(201);
});

const long = (length: number) => "a".repeat(length);

describe("invalid input is not saved", () => {
  test.each([
    ["url", "links", link, "javascript:alert(1)"],
    ["url", "links", link, "mailto:hello@example.com"],
    ["kind", "links", link, "fax"],
    ["section", "links", link, "both"],
    ["link", "favourites", favourite, "javascript:alert(1)"],
    ["name", "favourites", favourite, long(101)],
    ["description", "favourites", favourite, long(1001)],
    ["name", "skills", skill, long(51)],
    ["displayOrder", "skills", skill, -1],
  ])("when the %s of the %s is wrong", async (field, resource, entry, value) => {
    const response = await api.administrator("POST", `/api/admin/${resource}`, {
      ...entry,
      [field]: value,
    });
    const list = await api.administrator("GET", `/api/admin/${resource}`);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { fields: [{ field }] } });
    expect(await list.json()).toEqual([]);
  });

  test.each([
    ["avatar", "javascript:alert(1)"],
    ["name", long(101)],
    ["title", long(101)],
    ["bio", long(5001)],
  ])("when the %s of the profile is wrong", async (field, value) => {
    const response = await api.administrator("PUT", "/api/admin/profile", {
      ...profile,
      [field]: value,
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { fields: [{ field }] } });
    expect(await read("profile")).toEqual(nothing);
  });
});
