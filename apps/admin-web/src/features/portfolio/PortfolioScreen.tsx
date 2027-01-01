import type { Section } from "@profile-hub/types";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ProjectList } from "./ProjectList";
import { SectionFilter } from "./SectionFilter";
import { getListProjectsQueryKey, useListProjects } from "@/api/endpoints/projects/projects";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";
import { Stats } from "@/components/Stats";
import { useShownEntries } from "@/hooks/use-entry-list";
import { sectionLabels, sections } from "@/lib/sections";
import { buttonClass } from "@/utils/button-class";

export const PortfolioScreen = () => {
  const query = useListProjects();
  const withChanges = useShownEntries(getListProjectsQueryKey());
  const [chosen, setChosen] = useState<Section>();
  const shownSections = sections.filter((section) => chosen === undefined || section === chosen);

  return (
    <>
      <div className={"flex flex-wrap items-center justify-between gap-3"}>
        <PageHeading>{"Portfolio管理"}</PageHeading>
        <Link to={"/portfolio/new"} className={buttonClass()}>
          {"＋ 新しいPortfolio"}
        </Link>
      </div>
      <SectionFilter chosen={chosen} onChoose={setChosen} />
      <QueryResult query={query}>
        {(projects) => {
          const shown = withChanges(projects).filter(({ section }) =>
            shownSections.includes(section),
          );
          return (
            <>
              <Stats
                values={{
                  登録数: shown.length,
                  リンクあり: shown.filter((project) => project.repositoryUrl ?? project.demoUrl)
                    .length,
                  画像あり: shown.filter(({ imageUrl }) => imageUrl).length,
                }}
              />
              {shownSections.map((section) => (
                <ProjectList
                  key={sectionLabels[section]}
                  section={section}
                  projects={shown.filter((project) => project.section === section)}
                />
              ))}
            </>
          );
        }}
      </QueryResult>
    </>
  );
};
