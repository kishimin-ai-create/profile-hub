import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { linkKindLabels } from "./link-kinds";
import { createLink, updateLink } from "@/api/endpoints/links/links";
import { EditorForm } from "@/components/EditorForm";
import { SelectField } from "@/components/SelectField";
import { TextField } from "@/components/TextField";
import { linkAddress, requiredSection } from "@/lib/form-schemas";
import { sectionLabels } from "@/lib/sections";
import { type Link, LinkKind } from "@/models";
import { nextOrder } from "@/utils/next-order";

const linkSchema = z
  .object({
    section: requiredSection,
    kind: z.enum(LinkKind, "種類を選んでください。"),
    url: linkAddress,
  })
  .refine(({ kind, url }) => kind === "email" || !url.startsWith("mailto:"), {
    path: ["url"],
    message: "mailto: は、種類がメールのときだけ使えます。",
  });

type LinkEditorProps = {
  /** Nothing means a new link. */
  link: Link | undefined;
  links: readonly Link[];
};

export const LinkEditor = ({ link, links }: LinkEditorProps) => {
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(linkSchema),
    defaultValues: {
      section: link?.section ?? ("" as Link["section"]),
      kind: link?.kind ?? ("" as Link["kind"]),
      url: link?.url ?? "",
    },
  });
  const { register, formState } = form;
  const { errors } = formState;

  const save = (values: z.output<typeof linkSchema>) => {
    if (link?.section === values.section) {
      return updateLink(link.id, { ...values, displayOrder: link.displayOrder });
    }
    // New in its section, so it comes last there.
    const neighbours = links.filter(({ section }) => section === values.section);
    const last = { ...values, displayOrder: nextOrder(neighbours) };
    return link ? updateLink(link.id, last) : createLink(last);
  };

  return (
    <EditorForm
      form={form}
      save={save}
      leave={() => navigate({ to: "/profile", ignoreBlocker: true })}
    >
      <SelectField
        label={"分野"}
        options={sectionLabels}
        error={errors.section?.message}
        {...register("section")}
      />
      <SelectField
        label={"種類"}
        options={linkKindLabels}
        error={errors.kind?.message}
        {...register("kind")}
      />
      <TextField label={"URL"} error={errors.url?.message} {...register("url")} />
    </EditorForm>
  );
};
