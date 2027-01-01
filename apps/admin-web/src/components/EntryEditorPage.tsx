import type { UseQueryResult } from "@tanstack/react-query";
import { type ReactNode, Fragment } from "react";
import { PageHeading } from "./PageHeading";
import { QueryResult } from "./QueryResult";

type EntryEditorPageProps<Entry> = {
  /** What an entry is called, for the heading and when it does not exist. */
  noun: string;
  id: number | "new";
  query: UseQueryResult<Entry[]>;
  /** The link back to the list. */
  back: ReactNode;
  /** Draws the editor. There is no entry when a new one is added. */
  children: (entry: Entry | undefined, entries: Entry[]) => ReactNode;
};

/** The page around the editor of one entry of a list. */
export const EntryEditorPage = <Entry extends { id: number }>({
  noun,
  id,
  query,
  back,
  children,
}: EntryEditorPageProps<Entry>) => (
  <>
    <PageHeading>{id === "new" ? `${noun}を追加` : `${noun}を編集`}</PageHeading>
    {back}
    <QueryResult query={query}>
      {(entries) => {
        const entry = entries.find((each) => each.id === id);
        if (id !== "new" && entry === undefined) {
          return <p>{`この${noun}は見つかりません。削除されたかもしれません。`}</p>;
        }
        // Each entry has an editor of its own, which must not keep the input for another one.
        return <Fragment key={id}>{children(entry, entries)}</Fragment>;
      }}
    </QueryResult>
  </>
);
