import { readdirSync } from "node:fs";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from "drizzle-kit/api";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/d1/migrator";

import { openLocalDatabase } from "./local-database";
import * as schema from "./schema";
import { seed } from "./seed";

const { favourites, portfolios, skills, socialLinks, users } = schema;
const migrationsFolder = join(import.meta.dirname, "../../../drizzle");

const aPortfolio = { name: "A", summary: "B", technologies: ["C"], displayOrder: 1 };
const aFavourite = { name: "A", description: "B", link: "https://example.com", displayOrder: 1 };
const aSocialLink = { kind: "github", url: "https://example.com", displayOrder: 1 };

let local: Awaited<ReturnType<typeof openLocalDatabase>>;

beforeAll(async () => {
  local = await openLocalDatabase({ persist: false });
  await migrate(local.database, { migrationsFolder });
});

afterAll(async () => {
  await local.close();
});

const failsWith = (message: string) => ({
  cause: { message: expect.stringContaining(message) },
});

describe("the migrations", () => {
  test("create exactly the six agreed tables", async () => {
    const tables = await local.database.all<{ name: string }>(
      sql`SELECT name FROM sqlite_master WHERE type = 'table'
          AND name NOT LIKE '\\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'
          ORDER BY name`,
    );

    expect(tables.map(({ name }) => name)).toEqual([
      "favourites",
      "portfolios",
      "profiles",
      "skills",
      "social_links",
      "users",
    ]);
  });

  test("leave nothing of the schema out", async () => {
    const latest = readdirSync(join(migrationsFolder, "meta"))
      .filter((name) => name.endsWith("_snapshot.json"))
      .sort()
      .at(-1);
    const migrated = await Bun.file(join(migrationsFolder, "meta", String(latest))).json();

    const missing = await generateSQLiteMigration(
      migrated,
      await generateSQLiteDrizzleJson(schema),
    );

    expect(missing).toEqual([]);
  });
});

describe("the database", () => {
  test.each(["engineering", "hobby"] as const)(
    "keeps entries of the section %s",
    async (section) => {
      const [portfolio] = await local.database
        .insert(portfolios)
        .values({ ...aPortfolio, section })
        .returning();
      const [link] = await local.database
        .insert(socialLinks)
        .values({ ...aSocialLink, section })
        .returning();

      expect(portfolio).toMatchObject({ section, technologies: ["C"] });
      expect(link).toMatchObject({ section });
    },
  );

  test.each([
    ["project", portfolios, aPortfolio, "portfolios_section_check"],
    ["link", socialLinks, aSocialLink, "social_links_section_check"],
  ])("rejects a %s of an unknown section", async (_, table, entry, constraint) => {
    const insertion = local.database.insert(table).values({ ...entry, section: "both" as never });

    await expect(insertion.execute()).rejects.toMatchObject(failsWith(constraint));
  });

  test.each(["javascript:alert(1)", "mailto:a@example.com", "example.com", "https://"])(
    "rejects %s as the link of a favourite",
    async (link) => {
      const insertion = local.database.insert(favourites).values({ ...aFavourite, link });

      await expect(insertion.execute()).rejects.toMatchObject(failsWith("favourites_link_check"));
    },
  );

  test.each(["http://example.com", "https://example.com/a?b=c"])(
    "accepts %s as the link of a favourite",
    async (link) => {
      const [favourite] = await local.database
        .insert(favourites)
        .values({ ...aFavourite, link })
        .returning();

      expect(favourite).toMatchObject({ link });
    },
  );

  test.each([
    ["projects", portfolios, { ...aPortfolio, section: "hobby" }],
    ["links", socialLinks, { ...aSocialLink, section: "hobby" }],
    ["favourites", favourites, aFavourite],
    ["skills", skills, { name: "A", displayOrder: 1 }],
  ] as const)("allows two %s with the same display order", async (_, table, entry) => {
    const added = await local.database.insert(table).values([entry, entry]).returning();

    expect(added.map(({ displayOrder }) => displayOrder)).toEqual([1, 1]);
  });

  test("rejects a second administrator with the same email address", async () => {
    const user = { email: "admin@example.com", passwordHash: "x" };
    await local.database.insert(users).values(user);

    await expect(local.database.insert(users).values(user).execute()).rejects.toMatchObject(
      failsWith("UNIQUE constraint failed: users.email"),
    );
  });

  test("does not use the id of a deleted entry again", async () => {
    const add = () =>
      local.database.insert(skills).values({ name: "A", displayOrder: 1 }).returning();
    const [first] = await add();
    await local.database.delete(skills).where(eq(skills.id, Number(first?.id)));
    const [second] = await add();

    expect(Number(second?.id)).toBeGreaterThan(Number(first?.id));
  });

  test("records when an entry was created and last updated", async () => {
    const before = Date.now();
    const [created] = await local.database
      .insert(skills)
      .values({ name: "A", displayOrder: 1, updatedAt: new Date(0) })
      .returning();
    const [updated] = await local.database
      .update(skills)
      .set({ name: "B" })
      .where(eq(skills.id, Number(created?.id)))
      .returning();

    expect(created?.createdAt.getTime()).toBeWithin(before - 1000, Date.now() + 1000);
    expect(updated?.updatedAt.getTime()).toBeWithin(before - 1000, Date.now() + 1000);
  });
});

test("the seed fills both sections", async () => {
  const seeded = await openLocalDatabase({ persist: false });
  await migrate(seeded.database, { migrationsFolder });

  await seed(seeded.database);
  const projects = await seeded.database.select().from(portfolios).orderBy(portfolios.section);
  const links = await seeded.database.select().from(socialLinks).orderBy(socialLinks.section);
  await seeded.close();

  expect(projects.map(({ section }) => section)).toEqual(["engineering", "hobby"]);
  expect(links.map(({ section }) => section)).toEqual(["engineering", "hobby"]);
  expect(projects.map(({ technologies }) => technologies.length)).not.toContain(0);
});
