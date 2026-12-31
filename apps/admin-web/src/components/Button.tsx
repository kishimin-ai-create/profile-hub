import type { ComponentProps } from "react";

const styles = {
  primary: "bg-accent text-ink",
  secondary: "bg-soft text-ink aria-pressed:bg-accent",
} as const;

type ButtonProps = ComponentProps<"button"> & { appearance?: keyof typeof styles };

/** The text is dark on the accent, because white would have a contrast of only 1.9:1. */
export const Button = ({ appearance = "primary", className = "", ...props }: ButtonProps) => (
  <button
    type={"button"}
    {...props}
    className={`min-h-11 cursor-pointer rounded-[10px] px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${styles[appearance]} ${className}`}
  />
);
