import type { Section } from "@profile-hub/types";
import { Link } from "@tanstack/react-router";
import {
  deleteProject,
  getListProjectsQueryKey,
  reorderProjects,
} from "@/api/endpoints/projects/projects";
import { EntryList } from "@/components/EntryList";
import { useEntryList } from "@/hooks/use-entry-list";
import { sectionLabels } from "@/lib/sections";
import type { Project } from "@/models";
import { buttonClass } from "@/utils/button-class";

type ProjectListProps = { section: Section; projects: readonly Project[] };

/** The projects of one section. Moving them never touches the other section. */
export const ProjectList = ({ section, projects }: ProjectListProps) => {
  const actions = useEntryList(getListProjectsQueryKey(), {
    sendOrder: (ids) => reorderProjects({ section, ids }),
    sendDeletion: deleteProject,
  });
  const label = sectionLabels[section];

  return (
    <section aria-label={label} className={"flex flex-col gap-3"}>
      <h2 className={"text-lg font-bold"}>{label}</h2>
      <EntryList
        entries={projects}
        nameOf={({ name }) => name}
        actions={actions}
        editLink={({ id, name }) => (
          <Link
            to={"/portfolio/$id"}
            params={{ id }}
            aria-label={`「${name}」を編集`}
            className={buttonClass("secondary")}
          >
            {"編集"}
          </Link>
        )}
      >
        {({ name, technologies }) => (
          <>
            <p className={"text-[15px] font-semibold"}>{name}</p>
            <p className={"text-xs text-muted"}>{technologies.join(" · ")}</p>
            <p className={"text-xs font-semibold text-link"}>{label}</p>
          </>
        )}
      </EntryList>
    </section>
  );
};
