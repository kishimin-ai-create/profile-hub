import { Link } from "@tanstack/react-router";
import {
  deleteFavourite,
  getListFavouritesQueryKey,
  reorderFavourites,
} from "@/api/endpoints/favourites/favourites";
import { EntryList } from "@/components/EntryList";
import { useEntryList, useShownEntries } from "@/hooks/use-entry-list";
import type { Favourite } from "@/models";
import { buttonClass } from "@/utils/button-class";

type FavouriteListProps = { favourites: readonly Favourite[] };

export const FavouriteList = ({ favourites }: FavouriteListProps) => {
  const withChanges = useShownEntries(getListFavouritesQueryKey());
  const actions = useEntryList(getListFavouritesQueryKey(), {
    sendOrder: (ids) => reorderFavourites({ ids }),
    sendDeletion: deleteFavourite,
  });

  return (
    <EntryList
      entries={withChanges(favourites)}
      nameOf={({ name }) => name}
      actions={actions}
      editLink={({ id, name }) => (
        <Link
          to={"/hobby"}
          search={{ edit: id }}
          aria-label={`「${name}」を編集`}
          className={buttonClass("secondary")}
        >
          {"編集"}
        </Link>
      )}
    >
      {({ name, description, link }) => (
        <>
          <p className={"text-[15px] font-semibold"}>{name}</p>
          <p className={"text-xs text-muted"}>{description}</p>
          <a
            href={link}
            target={"_blank"}
            rel={"noopener noreferrer"}
            className={"text-xs break-all text-link underline"}
          >
            {link}
          </a>
        </>
      )}
    </EntryList>
  );
};
