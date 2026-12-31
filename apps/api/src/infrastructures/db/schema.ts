import { type Section, SECTIONS } from "@profile-hub/types";
import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { linkKinds } from "../../usecases/content";

const sections = Object.values(SECTIONS) as [Section, ...Section[]];

const now = sql`(CAST(unixepoch('subsec') * 1000 AS INTEGER))`;

const commonColumns = {
  id: integer("id").primaryKey({ autoIncrement: true }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(now),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(now)
    .$onUpdate(() => new Date()),
};

const displayOrder = integer("display_order").notNull();
// SQLite does not enforce an enum by itself, so both tables add a CHECK.
// Stryker disable next-line ObjectLiteral: Drizzle uses the enum only as a type.
const section = text("section", { enum: sections }).notNull();
const allowedSection = sql.raw(`section IN (${sections.map((name) => `'${name}'`).join(", ")})`);

export const users = sqliteTable("users", {
  ...commonColumns,
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

export const profiles = sqliteTable("profiles", {
  ...commonColumns,
  name: text("name").notNull(),
  title: text("title").notNull(),
  bio: text("bio").notNull(),
  avatar: text("avatar").notNull(),
});

export const skills = sqliteTable(
  "skills",
  { ...commonColumns, name: text("name").notNull(), displayOrder },
  (table) => [index("skills_display_order_index").on(table.displayOrder)],
);

export const portfolios = sqliteTable(
  "portfolios",
  {
    ...commonColumns,
    section,
    name: text("name").notNull(),
    summary: text("summary").notNull(),
    technologies: text("technologies", { mode: "json" }).$type<string[]>().notNull(),
    repositoryUrl: text("repository_url"),
    demoUrl: text("demo_url"),
    imageUrl: text("image_url"),
    displayOrder,
  },
  (table) => [
    index("portfolios_section_display_order_index").on(table.section, table.displayOrder),
    check("portfolios_section_check", allowedSection),
  ],
);

export const favourites = sqliteTable(
  "favourites",
  {
    ...commonColumns,
    name: text("name").notNull(),
    description: text("description").notNull(),
    link: text("link").notNull(),
    displayOrder,
  },
  (table) => [
    index("favourites_display_order_index").on(table.displayOrder),
    check("favourites_link_check", sql.raw("link LIKE 'http://_%' OR link LIKE 'https://_%'")),
  ],
);

export const socialLinks = sqliteTable(
  "social_links",
  {
    ...commonColumns,
    section,
    // Stryker disable next-line ObjectLiteral: Drizzle uses the enum only as a type.
    kind: text("kind", { enum: linkKinds }).notNull(),
    url: text("url").notNull(),
    displayOrder,
  },
  (table) => [
    index("social_links_section_display_order_index").on(table.section, table.displayOrder),
    check("social_links_section_check", allowedSection),
  ],
);

/** Failed sign-ins. No content: nothing in the memory of a Worker survives between requests. */
export const signInAttempts = sqliteTable("sign_in_attempts", {
  address: text("address").primaryKey(),
  count: integer("count").notNull(),
  endsAt: integer("ends_at", { mode: "timestamp_ms" }).notNull(),
});

/** Sessions that ended before their token expired. */
export const revokedSessions = sqliteTable("revoked_sessions", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});
