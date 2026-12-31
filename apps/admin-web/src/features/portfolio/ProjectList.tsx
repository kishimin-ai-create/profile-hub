import type { Section } from "@profile-hub/types";
import {
  deleteProject,
  getListProjectsQueryKey,
  reorderProjects,
} from "@/api/endpoints/projects/projects";
import { EntryList } from "@/components/EntryList";
import { useEntryList } from "@/hooks/use-entry-list";
import { sectionLabels } from "@/lib/sections";
import type { Project } from "@/models";

type ProjectListProps = { section: Section; projects: readonly Project[] };

/** The projects of one section. Moving them never touches the other section. */
export const ProjectList = ({ section, projects }: ProjectListProps) => {
  const { reorder, remove } = useEntryList<Project>({
    queryKey: getListProjectsQueryKey(),
    sendOrder: (entries) => reorderProjects({ section, ids: entries.map(({ id }) => id) }),
    sendDeletion: deleteProject,
  });
  const label = sectionLabels[section];

  return (
    <section aria-label={label} className={"flex flex-col gap-3"}>
      <h2 className={"text-lg font-bold"}>{label}</h2>
      <EntryList
        entries={projects}
        nameOf={({ name }) => name}
        onReorder={reorder}
        onDelete={remove}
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
