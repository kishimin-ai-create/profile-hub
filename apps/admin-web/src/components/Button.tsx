import type { ComponentProps } from "react";
import { type Appearance, buttonClass } from "@/utils/button-class";

type ButtonProps = ComponentProps<"button"> & { appearance?: Appearance };

export const Button = ({ appearance, className = "", ...props }: ButtonProps) => (
  <button type={"button"} {...props} className={`${buttonClass(appearance)} ${className}`} />
);
