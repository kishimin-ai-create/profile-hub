import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "./Button";
import { UnsavedChanges } from "./UnsavedChanges";
import { showApiError } from "@/lib/form-errors";

type EditorFormProps<Input extends FieldValues, Output> = {
  form: UseFormReturn<Input, unknown, Output>;
  save: (values: Output) => Promise<unknown>;
  /** Leaves the editor without the warning of this form, or makes it ready for more changes. */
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
  const { mutate } = useMutation({
    mutationFn: save,
    meta: { showsErrors: true },
    onSuccess: () => {
      toast.success("保存しました。");
      return queryClient.invalidateQueries();
    },
  });
  const { errors, isDirty, isSubmitting } = formState;
  const submit = handleSubmit(
    (values) =>
      // `mutate` calls these only while this editor is there, so that an old one that is still
      // saving cannot close a new one.
      new Promise<void>((unlock) => {
        mutate(values, {
          onSuccess: () =>
            void leave().then(() => {
              unlock();
            }),
          onError: (error) => {
            showApiError(error, Object.keys(getValues()) as FieldPath<Input>[], setError);
            unlock();
          },
        });
      }),
  );

  return (
    <form
      noValidate
      className={"flex max-w-[520px] flex-col gap-4"}
      onSubmit={(event) => {
        if (isSubmitting) {
          event.preventDefault();
          return;
        }
        void submit(event);
      }}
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

      {/* Not `disabled`, which would take the focus away from a form that stays. */}
      <Button type={"submit"} aria-disabled={isSubmitting} className={"self-start"}>
        {isSubmitting ? "保存しています…" : "保存する"}
      </Button>
    </form>
  );
};
