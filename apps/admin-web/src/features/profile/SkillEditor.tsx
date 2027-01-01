import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createSkill, updateSkill } from "@/api/endpoints/skills/skills";
import { EditorForm } from "@/components/EditorForm";
import { TextField } from "@/components/TextField";
import { requiredText } from "@/lib/form-schemas";
import type { Skill } from "@/models";
import { nextOrder } from "@/utils/next-order";

const skillSchema = z.object({ name: requiredText("名前", 50) });

type SkillEditorProps = {
  /** Nothing means a new skill. */
  skill: Skill | undefined;
  skills: readonly Skill[];
};

export const SkillEditor = ({ skill, skills }: SkillEditorProps) => {
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(skillSchema),
    defaultValues: { name: skill?.name ?? "" },
  });
  const { register, formState } = form;

  return (
    <EditorForm
      form={form}
      save={({ name }) =>
        skill
          ? updateSkill(skill.id, { name, displayOrder: skill.displayOrder })
          : createSkill({ name, displayOrder: nextOrder(skills) })
      }
      leave={() => navigate({ to: "/profile", ignoreBlocker: true })}
    >
      <TextField label={"名前"} error={formState.errors.name?.message} {...register("name")} />
    </EditorForm>
  );
};
