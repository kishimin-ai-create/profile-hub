import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "./Button";
import { UnsavedChanges } from "./UnsavedChanges";
import { showApiError } from "@/lib/form-errors";

type EditorFormProps<Input extends FieldValues, Output> = {
  form: UseFormReturn<Input, unknown, Output>;
  save: (values: Output) => Promise<unknown>;
  /** Leaves the editor, without the warning of this form. */
  leave: () => Promise<unknown>;
  children: ReactNode;
};

/** Saves once, shows what the API refused, and warns before unsaved changes get lost. */
export const EditorForm = <Input extends FieldValues, Output>({
  form: { handleSubmit, setError, getValues, formState },
  save,
  leave,
  children,
}: EditorFormProps<Input, Output>) => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { mutateAsync } = useMutation({ mutationFn: save, meta: { showsErrors: true } });
  const { errors, isDirty, isSubmitting } = formState;
  const submit = handleSubmit(async (values) => {
    const { href } = router.state.location;
    try {
      await mutateAsync(values);
    } catch (error) {
      showApiError(error, Object.keys(getValues()) as FieldPath<Input>[], setError);
      return;
    }
    toast.success("保存しました。");
    await queryClient.invalidateQueries();
    // Whoever went somewhere else while it was saved stays there.
    if (router.state.location.href === href) {
      await leave();
    }
  });

  return (
    <form
      noValidate
      className={"flex max-w-[520px] flex-col gap-4"}
      onSubmit={(event) => void submit(event)}
    >
      <UnsavedChanges hasChanges={isDirty} />

      {errors.root && (
        <p role={"alert"} className={"text-sm text-danger"}>
          {errors.root.message}
        </p>
      )}

      {/* What is typed while it is saved would get lost. */}
      <fieldset disabled={isSubmitting} className={"flex flex-col gap-4"}>
        {children}
      </fieldset>

      {isDirty && <p className={"text-xs font-semibold text-danger"}>{"未保存の変更があります"}</p>}

      <Button type={"submit"} disabled={isSubmitting} className={"self-start"}>
        {isSubmitting ? "保存しています…" : "保存する"}
      </Button>
    </form>
  );
};
