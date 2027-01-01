import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { saveProfile } from "@/api/endpoints/profile/profile";
import { EditorForm } from "@/components/EditorForm";
import { TextArea } from "@/components/TextArea";
import { TextField } from "@/components/TextField";
import { requiredAddress, requiredText } from "@/lib/form-schemas";
import type { Profile } from "@/models";

const profileSchema = z.object({
  name: requiredText("名前", 100),
  title: requiredText("肩書き", 100),
  bio: requiredText("自己紹介", 5000),
  avatar: requiredAddress,
});

type ProfileFormProps = {
  /** Nothing until it is saved for the first time. */
  profile: Profile | null;
};

export const ProfileForm = ({ profile }: ProfileFormProps) => {
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: profile ?? { name: "", title: "", bio: "", avatar: "" },
  });
  const { register, formState, reset, getValues } = form;
  const { errors } = formState;

  return (
    <EditorForm
      form={form}
      save={saveProfile}
      leave={() => {
        // This form stays, and what was saved is no change any more.
        reset(getValues());
        return Promise.resolve();
      }}
    >
      <TextField label={"名前"} error={errors.name?.message} {...register("name")} />
      <TextField label={"肩書き"} error={errors.title?.message} {...register("title")} />
      <TextArea label={"自己紹介"} error={errors.bio?.message} {...register("bio")} />
      <TextField
        label={"アイコン画像の URL"}
        type={"url"}
        error={errors.avatar?.message}
        {...register("avatar")}
      />
    </EditorForm>
  );
};
