import { type ReactNode, useId } from "react";

type Control = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
  className: string;
};

type FieldProps = {
  label: string;
  error: string | undefined;
  /** Draws the control, which has to take everything that it gets. */
  children: (control: Control) => ReactNode;
};

/** A control with its label and the reason why it is wrong. */
export const Field = ({ label, error, children }: FieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={"flex w-full flex-col gap-[7px]"}>
      <label htmlFor={id} className={"text-xs font-semibold text-muted"}>
        {label}
      </label>
      {children({
        id,
        "aria-invalid": error !== undefined,
        "aria-describedby": error && errorId,
        className:
          "min-h-[47px] w-full rounded-[10px] border border-line bg-white px-[14px] text-base aria-invalid:border-danger",
      })}
      {error && (
        <p id={errorId} role={"alert"} className={"text-xs text-danger"}>
          {error}
        </p>
      )}
    </div>
  );
};
