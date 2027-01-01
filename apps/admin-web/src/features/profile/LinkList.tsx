import type { Section } from "@profile-hub/types";
import { Link as RouterLink } from "@tanstack/react-router";
import { linkKindLabels } from "./link-kinds";
import { deleteLink, getListLinksQueryKey, reorderLinks } from "@/api/endpoints/links/links";
import { EntryList } from "@/components/EntryList";
import { useEntryList, useShownEntries } from "@/hooks/use-entry-list";
import { sectionLabels } from "@/lib/sections";
import type { Link } from "@/models";
import { buttonClass } from "@/utils/button-class";

type LinkListProps = { section: Section; links: readonly Link[] };

/** The links of one section. Moving them never touches the other section. */
export const LinkList = ({ section, links }: LinkListProps) => {
  const withChanges = useShownEntries(getListLinksQueryKey());
  const actions = useEntryList(getListLinksQueryKey(), {
    sendOrder: (ids) => reorderLinks({ section, ids }),
    sendDeletion: deleteLink,
  });
  const label = sectionLabels[section];

  return (
    <section aria-label={`${label} のリンク`} className={"flex flex-col gap-3"}>
      <h3 className={"font-bold"}>{label}</h3>
      <EntryList
        entries={withChanges(links).filter((link) => link.section === section)}
        nameOf={({ kind, url }) => `${linkKindLabels[kind]} ${url}`}
        actions={actions}
        editLink={({ id, kind, url }) => (
          <RouterLink
            to={"/profile"}
            search={{ link: id }}
            aria-label={`「${linkKindLabels[kind]} ${url}」を編集`}
            className={buttonClass("secondary")}
          >
            {"編集"}
          </RouterLink>
        )}
      >
        {({ kind, url }) => (
          <>
            <p className={"text-[15px] font-semibold"}>{linkKindLabels[kind]}</p>
            <p className={"text-xs break-all text-muted"}>{url}</p>
            <p className={"text-xs font-semibold text-link"}>{label}</p>
          </>
        )}
      </EntryList>
    </section>
  );
};
