import type { Section } from "@profile-hub/types";
import { Button } from "@/components/Button";
import { sectionLabels, sections } from "@/lib/sections";

type SectionFilterProps = {
  /** Nothing means both sections. */
  chosen: Section | undefined;
  onChoose: (section: Section | undefined) => void;
};

export const SectionFilter = ({ chosen, onChoose }: SectionFilterProps) => (
  <div role={"group"} aria-label={"分野で絞り込む"} className={"flex flex-wrap gap-2"}>
    {[undefined, ...sections].map((section) => (
      <Button
        key={section ?? "all"}
        appearance={section === chosen ? "primary" : "secondary"}
        aria-pressed={section === chosen}
        onClick={() => {
          onChoose(section);
        }}
      >
        {section ? sectionLabels[section] : "すべて"}
      </Button>
    ))}
  </div>
);
