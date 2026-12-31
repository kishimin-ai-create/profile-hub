import { type DrizzleD1Database } from "drizzle-orm/d1";

import { favourites, portfolios, profiles, skills, socialLinks } from "./schema";

/** Fills an empty local database with invented content for both sections. */
export const seed = async (database: DrizzleD1Database) => {
  await database.batch([
    database.insert(profiles).values({
      name: "Hanako Sample",
      title: "Software engineer",
      bio: "An invented person who builds small web applications.",
      avatar: "https://example.com/avatar.png",
    }),
    database.insert(skills).values([
      { name: "TypeScript", displayOrder: 1 },
      { name: "React", displayOrder: 2 },
    ]),
    database.insert(portfolios).values([
      {
        section: "engineering",
        name: "Sample Board",
        summary: "Shows the tasks of an invented team.",
        technologies: ["TypeScript", "Hono"],
        repositoryUrl: "https://example.com/sample-board",
        displayOrder: 1,
      },
      {
        section: "hobby",
        name: "Sample Garden",
        summary: "Records the plants of an invented garden.",
        technologies: ["React"],
        demoUrl: "https://example.com/sample-garden",
        displayOrder: 1,
      },
    ]),
    database.insert(favourites).values([
      {
        name: "Night walks",
        description: "Quiet streets and a warm drink.",
        link: "https://example.com/night-walks",
        displayOrder: 1,
      },
    ]),
    database.insert(socialLinks).values([
      {
        section: "engineering",
        kind: "github",
        url: "https://example.com/engineering",
        displayOrder: 1,
      },
      { section: "hobby", kind: "x", url: "https://example.com/hobby", displayOrder: 1 },
    ]),
  ]);
};
