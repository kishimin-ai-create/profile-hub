import { Link } from "@tanstack/react-router";
import { SkillEditor } from "./SkillEditor";
import { useListSkills } from "@/api/endpoints/skills/skills";
import { EntryEditorPage } from "@/components/EntryEditorPage";

type SkillEditorScreenProps = { id: number | "new" };

export const SkillEditorScreen = ({ id }: SkillEditorScreenProps) => {
  const query = useListSkills();

  return (
    <EntryEditorPage
      noun={"技術"}
      id={id}
      query={query}
      back={
        <Link to={"/profile"} className={"text-sm text-link underline"}>
          {"Profile に戻る"}
        </Link>
      }
    >
      {(skill, skills) => <SkillEditor skill={skill} skills={skills} />}
    </EntryEditorPage>
  );
};
