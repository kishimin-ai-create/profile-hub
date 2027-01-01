import { type Section } from "@profile-hub/types";

import { type CollectionRepository } from "./collection";

type Entry<Input> = Input & Readonly<{ id: number; updatedAt: Date }>;
type Repository<Input> = CollectionRepository<Input, Entry<Input>>;

export type ProjectInput = Readonly<{
  section: Section;
  name: string;
  summary: string;
  technologies: string[];
  repositoryUrl: string | null;
  demoUrl: string | null;
  imageUrl: string | null;
  displayOrder: number;
}>;
export type PortfolioRepository = Repository<ProjectInput> &
  Readonly<{ find: (id: number) => Promise<Entry<ProjectInput> | undefined> }>;

export type SkillInput = Readonly<{ name: string; displayOrder: number }>;
export type SkillRepository = Repository<SkillInput>;

export type FavouriteInput = Readonly<{
  name: string;
  description: string;
  link: string;
  displayOrder: number;
}>;
export type FavouriteRepository = Repository<FavouriteInput>;

export const linkKinds = ["github", "articles", "email", "x"] as const;
export type LinkInput = Readonly<{
  section: Section;
  kind: (typeof linkKinds)[number];
  url: string;
  displayOrder: number;
}>;
export type LinkRepository = Repository<LinkInput>;

export type Profile = Readonly<{ name: string; title: string; bio: string; avatar: string }>;
export type ProfileRepository = Readonly<{
  /** Finds nothing until the administrator has saved the profile once. */
  read: () => Promise<Profile | undefined>;
  save: (profile: Profile) => Promise<Profile>;
}>;
