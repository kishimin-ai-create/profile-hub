import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createProject, updateProject } from "@/api/endpoints/projects/projects";
import { EditorForm } from "@/components/EditorForm";
import { SelectField } from "@/components/SelectField";
import { TextArea } from "@/components/TextArea";
import { TextField } from "@/components/TextField";
import { nameList, optionalAddress, requiredSection, requiredText } from "@/lib/form-schemas";
import { sectionLabels } from "@/lib/sections";
import type { Project } from "@/models";
import { nextOrder } from "@/utils/next-order";

const projectSchema = z.object({
  section: requiredSection,
  name: requiredText("名前", 100),
  summary: requiredText("概要", 1000),
  repositoryUrl: optionalAddress,
  demoUrl: optionalAddress,
  technologies: nameList,
  imageUrl: optionalAddress,
});

type ProjectEditorProps = {
  /** Nothing means a new project. */
  project: Project | undefined;
  projects: readonly Project[];
};

export const ProjectEditor = ({ project, projects }: ProjectEditorProps) => {
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      section: project?.section ?? ("" as Project["section"]),
      name: project?.name ?? "",
      summary: project?.summary ?? "",
      repositoryUrl: project?.repositoryUrl ?? "",
      demoUrl: project?.demoUrl ?? "",
      technologies: project?.technologies.join(", ") ?? "",
      imageUrl: project?.imageUrl ?? "",
    },
  });
  const { register, formState } = form;
  const { errors, dirtyFields } = formState;

  const save = (input: z.output<typeof projectSchema>) => {
    // A name with a comma in it would fall apart, so names that nobody touched stay as they are.
    // Stryker disable next-line OptionalChaining: a new project cannot be saved without touching them.
    const untouched = dirtyFields.technologies ? undefined : project?.technologies;
    const values = { ...input, technologies: untouched ?? input.technologies };
    if (project?.section === values.section) {
      return updateProject(project.id, { ...values, displayOrder: project.displayOrder });
    }
    // New in its section, so it comes last there.
    const neighbours = projects.filter(({ section }) => section === values.section);
    const last = { ...values, displayOrder: nextOrder(neighbours) };
    return project ? updateProject(project.id, last) : createProject(last);
  };

  return (
    <EditorForm
      form={form}
      save={save}
      leave={() => navigate({ to: "/portfolio", ignoreBlocker: true })}
    >
      <SelectField
        label={"分野"}
        options={sectionLabels}
        error={errors.section?.message}
        {...register("section")}
      />
      <TextField label={"名前"} error={errors.name?.message} {...register("name")} />
      <TextArea label={"概要"} error={errors.summary?.message} {...register("summary")} />
      <TextField
        label={"Repository URL"}
        type={"url"}
        error={errors.repositoryUrl?.message}
        {...register("repositoryUrl")}
      />
      <TextField
        label={"Demo URL"}
        type={"url"}
        error={errors.demoUrl?.message}
        {...register("demoUrl")}
      />
      <TextArea
        label={"Technologies（カンマ区切り）"}
        error={errors.technologies?.message}
        {...register("technologies")}
      />
      <TextField
        label={"Image URL"}
        type={"url"}
        error={errors.imageUrl?.message}
        {...register("imageUrl")}
      />
    </EditorForm>
  );
};
