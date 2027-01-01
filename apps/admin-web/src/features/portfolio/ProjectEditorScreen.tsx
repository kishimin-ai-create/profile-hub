import { Link } from "@tanstack/react-router";
import { ProjectEditor } from "./ProjectEditor";
import { useListProjects } from "@/api/endpoints/projects/projects";
import { EntryEditorPage } from "@/components/EntryEditorPage";

type ProjectEditorScreenProps = { id: number | "new" };

export const ProjectEditorScreen = ({ id }: ProjectEditorScreenProps) => {
  const query = useListProjects();

  return (
    <EntryEditorPage
      noun={"Portfolio"}
      id={id}
      query={query}
      back={
        <Link to={"/portfolio"} className={"text-sm text-link underline"}>
          {"一覧に戻る"}
        </Link>
      }
    >
      {(project, projects) => <ProjectEditor project={project} projects={projects} />}
    </EntryEditorPage>
  );
};
