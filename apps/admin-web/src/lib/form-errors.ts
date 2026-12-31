import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { invalidFieldsOf, messageOf } from "./api-error";

/**
 * Shows a failure of the API in the form: at each field that it refused, or above the form when it
 * named none that the form has. The reasons of the API are not in Japanese, so they stay out.
 */
export const showApiError = <Values extends FieldValues>(
  error: unknown,
  fields: readonly FieldPath<Values>[],
  setError: UseFormSetError<Values>,
) => {
  const refused = invalidFieldsOf(error);
  const shown = fields.filter((name) =>
    refused.some((field) => field === name || field.startsWith(`${name}.`)),
  );
  shown.forEach((name) => {
    setError(name, { message: "この内容は保存できません。入力を確認してください。" });
  });
  if (shown.length === 0) {
    setError("root", { message: messageOf(error) });
  }
};
