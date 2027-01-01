import type { Section } from "@profile-hub/types";
import { Button } from "@/components/Button";
import { sectionLabels, sections } from "@/lib/sections";

type SectionFilterProps = {
  /** Nothing means both sections. */
  chosen: Section | undefined;
  onChoose: (section: Section | undefined) => void;
};

const options = [
  { section: undefined, label: "すべて" },
  ...sections.map((section) => ({ section, label: sectionLabels[section] })),
];

export const SectionFilter = ({ chosen, onChoose }: SectionFilterProps) => (
  <div role={"group"} aria-label={"分野で絞り込む"} className={"flex flex-wrap gap-2"}>
    {options.map(({ section, label }) => (
      <Button
        key={label}
        appearance={"secondary"}
        aria-pressed={section === chosen}
        onClick={() => {
          onChoose(section);
        }}
      >
        {label}
      </Button>
    ))}
  </div>
);
