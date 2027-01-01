import type { ComponentProps } from "react";
import { Field } from "./Field";

type TextAreaProps = ComponentProps<"textarea"> & { label: string; error?: string | undefined };

/** A field for text of several lines. */
export const TextArea = ({ label, error, ...textarea }: TextAreaProps) => (
  <Field label={label} error={error}>
    {({ className, ...control }) => (
      <textarea rows={5} {...textarea} {...control} className={`${className} py-3`} />
    )}
  </Field>
);
