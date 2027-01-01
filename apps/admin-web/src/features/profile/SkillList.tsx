import { Link } from "@tanstack/react-router";
import { deleteSkill, getListSkillsQueryKey, reorderSkills } from "@/api/endpoints/skills/skills";
import { EntryList } from "@/components/EntryList";
import { useEntryList, useShownEntries } from "@/hooks/use-entry-list";
import type { Skill } from "@/models";
import { buttonClass } from "@/utils/button-class";

type SkillListProps = { skills: readonly Skill[] };

export const SkillList = ({ skills }: SkillListProps) => {
  const withChanges = useShownEntries(getListSkillsQueryKey());
  const actions = useEntryList(getListSkillsQueryKey(), {
    sendOrder: (ids) => reorderSkills({ ids }),
    sendDeletion: deleteSkill,
  });

  return (
    <EntryList
      entries={withChanges(skills)}
      nameOf={({ name }) => name}
      actions={actions}
      editLink={({ id, name }) => (
        <Link
          to={"/profile"}
          search={{ skill: id }}
          aria-label={`「${name}」を編集`}
          className={buttonClass("secondary")}
        >
          {"編集"}
        </Link>
      )}
    >
      {({ name }) => <p className={"text-[15px] font-semibold"}>{name}</p>}
    </EntryList>
  );
};
