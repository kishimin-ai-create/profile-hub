import { type ComponentProps, useId } from "react";

type TextFieldProps = ComponentProps<"input"> & { label: string; error?: string | undefined };

/** An input with its label and the reason why it is wrong. */
export const TextField = ({ label, error, ...input }: TextFieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={"flex w-full flex-col gap-[7px]"}>
      <label htmlFor={id} className={"text-xs font-semibold text-muted"}>
        {label}
      </label>
      <input
        {...input}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error && errorId}
        className={
          "h-[47px] w-full rounded-[10px] border border-line bg-white px-[14px] text-base aria-invalid:border-danger"
        }
      />
      {error && (
        <p id={errorId} role={"alert"} className={"text-xs text-danger"}>
          {error}
        </p>
      )}
    </div>
  );
};
