import type { ComponentProps } from "react";
import { Field } from "./Field";

type TextFieldProps = ComponentProps<"input"> & { label: string; error?: string | undefined };

export const TextField = ({ label, error, ...input }: TextFieldProps) => (
  <Field label={label} error={error}>
    {(control) => <input {...input} {...control} />}
  </Field>
);
