import { Link } from "@tanstack/react-router";
import { ProjectEditor } from "./ProjectEditor";
import { useListProjects } from "@/api/endpoints/projects/projects";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";

type ProjectEditorScreenProps = {
  /** Nothing means a new project. */
  id?: number;
};

export const ProjectEditorScreen = ({ id }: ProjectEditorScreenProps) => {
  const query = useListProjects();

  return (
    <>
      <PageHeading>{id === undefined ? "新しいPortfolio" : "Portfolioを編集"}</PageHeading>
      <Link to={"/portfolio"} className={"text-sm text-link underline"}>
        {"一覧に戻る"}
      </Link>
      <QueryResult query={query}>
        {(projects) => {
          const project = projects.find((each) => each.id === id);
          return id !== undefined && project === undefined ? (
            <p>{"この作品は見つかりません。削除されたかもしれません。"}</p>
          ) : (
            <ProjectEditor key={id} project={project} projects={projects} />
          );
        }}
      </QueryResult>
    </>
  );
};
