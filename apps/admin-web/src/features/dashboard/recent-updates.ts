import { sectionLabels } from "@/lib/sections";
import type { Favourite, Project } from "@/models";

export type Update = { key: string; name: string; kind: string; updatedAt: string };

const shownUpdates = 5;

/** What the administrator added or changed last, newest first. */
export const recentUpdates = (
  projects: readonly Project[],
  favourites: readonly Favourite[],
): Update[] =>
  [
    ...projects.map(({ id, name, section, updatedAt }) => ({
      key: `project-${id}`,
      name,
      kind: `${sectionLabels[section]} の作品`,
      updatedAt,
    })),
    ...favourites.map(({ id, name, updatedAt }) => ({
      key: `favourite-${id}`,
      name,
      kind: "好きなもの",
      updatedAt,
    })),
  ]
    .sort((one, other) => Date.parse(other.updatedAt) - Date.parse(one.updatedAt))
    .slice(0, shownUpdates);
