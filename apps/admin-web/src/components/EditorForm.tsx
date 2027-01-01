import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "./Button";
import { UnsavedChanges } from "./UnsavedChanges";
import { showApiError } from "@/lib/form-errors";

type EditorFormProps<Input extends FieldValues, Output> = {
  form: UseFormReturn<Input, unknown, Output>;
  save: (values: Output) => Promise<unknown>;
  /** Loads the lists again and leaves the editor, without the warning of the form. */
  onSaved: () => Promise<unknown>;
  children: ReactNode;
};

/** Saves once, shows what the API refused, and warns before unsaved changes get lost. */
export const EditorForm = <Input extends FieldValues, Output>({
  form: { handleSubmit, setError, getValues, formState },
  save,
  onSaved,
  children,
}: EditorFormProps<Input, Output>) => {
  const { mutateAsync } = useMutation({ mutationFn: save, meta: { showsErrors: true } });
  const { errors, isDirty, isSubmitting } = formState;
  const submit = handleSubmit(async (values) => {
    try {
      await mutateAsync(values);
    } catch (error) {
      showApiError(error, Object.keys(getValues()) as FieldPath<Input>[], setError);
      return;
    }
    toast.success("保存しました。");
    await onSaved();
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

      {children}

      {isDirty && <p className={"text-xs font-semibold text-danger"}>{"未保存の変更があります"}</p>}

      <Button type={"submit"} disabled={isSubmitting} className={"self-start"}>
        {isSubmitting ? "保存しています…" : "保存する"}
      </Button>
    </form>
  );
};
