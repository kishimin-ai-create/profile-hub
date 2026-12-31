import { type Section } from "@profile-hub/types";

import { ApplicationError } from "../errors/application-error";
import { requireReordering } from "./order";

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
export type Project = ProjectInput & Readonly<{ id: number }>;

export type PortfolioRepository = Readonly<{
  /** In the order of the administrator. */
  list: (section?: Section) => Promise<Project[]>;
  find: (id: number) => Promise<Project | undefined>;
  create: (input: ProjectInput) => Promise<Project>;
  /** Changes nothing and returns nothing when the project does not exist. */
  update: (id: number, input: ProjectInput) => Promise<Project | undefined>;
  remove: (id: number) => Promise<Project | undefined>;
  reorder: (ids: readonly number[]) => Promise<void>;
}>;

const requireProject = (project: Project | undefined) => {
  if (project === undefined) {
    throw new ApplicationError("not_found", "This project does not exist.");
  }
  return project;
};

/** Finds one project, or fails. */
export const getProject = async ({ find }: PortfolioRepository, id: number) =>
  requireProject(await find(id));

/** Replaces a project, or fails when it does not exist. */
export const updateProject = async (
  { update }: PortfolioRepository,
  id: number,
  input: ProjectInput,
) => requireProject(await update(id, input));

/** Deletes a project for good, or fails when it does not exist. */
export const deleteProject = async ({ remove }: PortfolioRepository, id: number) => {
  requireProject(await remove(id));
};

/** Puts the projects of one section in a new order. */
export const reorderProjects = async (
  { list, reorder }: PortfolioRepository,
  section: Section,
  ids: readonly number[],
) => {
  const projects = await list(section);
  requireReordering(
    projects.map(({ id }) => id),
    ids,
  );
  await reorder(ids);
};
