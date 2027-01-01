import type { ComponentProps } from "react";
import { Field } from "./Field";

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  error?: string | undefined;
  /** The label of each value. */
  options: Readonly<Record<string, string>>;
};

/** Nothing is chosen at first, so that nobody saves a value by accident. */
export const SelectField = ({ label, error, options, ...select }: SelectFieldProps) => (
  <Field label={label} error={error}>
    {(control) => (
      <select {...select} {...control}>
        <option value={""}>{"選択してください"}</option>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    )}
  </Field>
);
