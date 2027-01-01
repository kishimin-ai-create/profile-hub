const appearances = {
  primary: "bg-accent text-ink",
  secondary: "bg-soft text-ink aria-pressed:bg-accent",
} as const;

export type Appearance = keyof typeof appearances;

/**
 * The look of a button, also for links that look like one. The text is dark on the accent, because
 * white would have a contrast of only 1.9:1.
 */
export const buttonClass = (appearance: Appearance = "primary") =>
  `inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${appearances[appearance]}`;
