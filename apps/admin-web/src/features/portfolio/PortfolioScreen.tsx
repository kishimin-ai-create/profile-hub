import type { Section } from "@profile-hub/types";
import { useState } from "react";
import { ProjectList } from "./ProjectList";
import { SectionFilter } from "./SectionFilter";
import { useListProjects } from "@/api/endpoints/projects/projects";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";
import { Stats } from "@/components/Stats";
import { sectionLabels, sections } from "@/lib/sections";

export const PortfolioScreen = () => {
  const query = useListProjects();
  const [chosen, setChosen] = useState<Section>();
  const shownSections = sections.filter((section) => chosen === undefined || section === chosen);

  return (
    <>
      <PageHeading>{"Portfolio管理"}</PageHeading>
      <SectionFilter chosen={chosen} onChoose={setChosen} />
      <QueryResult query={query}>
        {(projects) => {
          const shown = projects.filter(({ section }) => shownSections.includes(section));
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
