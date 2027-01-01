import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  createFavourite,
  getListFavouritesQueryKey,
  updateFavourite,
} from "@/api/endpoints/favourites/favourites";
import { EditorForm } from "@/components/EditorForm";
import { TextArea } from "@/components/TextArea";
import { TextField } from "@/components/TextField";
import { requiredAddress, requiredText } from "@/lib/form-schemas";
import type { Favourite } from "@/models";
import { nextOrder } from "@/utils/next-order";

const favouriteSchema = z.object({
  name: requiredText("名前", 100),
  description: requiredText("説明", 1000),
  link: requiredAddress,
});

type FavouriteEditorProps = {
  /** Nothing means a new favourite. */
  favourite: Favourite | undefined;
  favourites: readonly Favourite[];
};

export const FavouriteEditor = ({ favourite, favourites }: FavouriteEditorProps) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(favouriteSchema),
    defaultValues: {
      name: favourite?.name ?? "",
      description: favourite?.description ?? "",
      link: favourite?.link ?? "",
    },
  });
  const { register, formState } = form;
  const { errors } = formState;

  return (
    <EditorForm
      form={form}
      save={(values) =>
        favourite
          ? updateFavourite(favourite.id, { ...values, displayOrder: favourite.displayOrder })
          : createFavourite({ ...values, displayOrder: nextOrder(favourites) })
      }
      onSaved={async () => {
        await queryClient.invalidateQueries({ queryKey: getListFavouritesQueryKey() });
        await navigate({ to: "/hobby", ignoreBlocker: true });
      }}
    >
      <TextField label={"名前"} error={errors.name?.message} {...register("name")} />
      <TextArea label={"説明"} error={errors.description?.message} {...register("description")} />
      <TextField label={"リンク"} type={"url"} error={errors.link?.message} {...register("link")} />
    </EditorForm>
  );
};
