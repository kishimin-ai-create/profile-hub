import type { ReactNode } from "react";

type PageHeadingProps = { children: ReactNode };

export const PageHeading = ({ children }: PageHeadingProps) => (
  <h1 className={"text-[30px] font-bold"}>{children}</h1>
);
