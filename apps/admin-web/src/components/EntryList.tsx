import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { DeleteButton } from "./DeleteButton";
import { EmptyMessage } from "./EmptyMessage";
import { canMove, type Direction, moveEntry } from "@/utils/move-entry";

type EntryListProps<Entry> = {
  entries: readonly Entry[];
  nameOf: (entry: Entry) => string;
  actions: { reorder: (entries: Entry[]) => void; remove: (id: number) => void };
  editLink: (entry: Entry) => ReactNode;
  /** What a row says about its entry, next to the buttons. */
  children: (entry: Entry) => ReactNode;
};

const arrows = [
  { direction: "up", sign: "↑", label: "1 つ上へ" },
  { direction: "down", sign: "↓", label: "1 つ下へ" },
] as const;

/** The entries in the order of the public site. Buttons move them, so the keyboard is enough. */
export const EntryList = <Entry extends { id: number }>({
  entries,
  nameOf,
  actions: { reorder, remove },
  editLink,
  children,
}: EntryListProps<Entry>) => {
  const [announcement, setAnnouncement] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<HTMLElement>(null);

  // A browser takes the focus away from an element that changes its place or disappears.
  useLayoutEffect(() => {
    if (document.activeElement === document.body) {
      nextFocus.current?.focus();
    }
  }, [entries]);

  const move = (index: number, name: string, direction: Direction) => {
    if (canMove(entries.length, index, direction)) {
      setAnnouncement(`「${name}」を${direction === "up" ? "上" : "下"}に移動しました。`);
      reorder(moveEntry(entries, index, direction));
    }
  };

  return (
    <div ref={list} role={"group"} aria-label={"一覧"} tabIndex={-1}>
      <p role={"status"} className={"sr-only"}>
        {announcement}
      </p>
      {entries.length === 0 && <EmptyMessage />}
      <ol
        className={"divide-y divide-line rounded-[14px] border border-line bg-white empty:hidden"}
      >
        {entries.map((entry, index) => {
          const name = nameOf(entry);
          return (
            <li
              key={entry.id}
              className={"flex flex-wrap items-center justify-between gap-3 px-5 py-4"}
            >
              <div className={"flex min-w-0 flex-1 basis-60 flex-col gap-1 break-words"}>
                {children(entry)}
              </div>
              <div className={"flex flex-wrap gap-[5px]"}>
                {arrows.map(({ direction, sign, label }) => (
                  <Button
                    key={direction}
                    appearance={"secondary"}
                    aria-label={`「${name}」を ${label}`}
                    // Not `disabled`, which would take the focus away at the end of the list.
                    aria-disabled={!canMove(entries.length, index, direction)}
                    onClick={(event) => {
                      nextFocus.current = event.currentTarget;
                      move(index, name, direction);
                    }}
                  >
                    {sign}
                  </Button>
                ))}
                {editLink(entry)}
                <DeleteButton
                  name={name}
                  onDelete={() => {
                    nextFocus.current = list.current;
                    setAnnouncement(`「${name}」を削除しました。`);
                    remove(entry.id);
                  }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
