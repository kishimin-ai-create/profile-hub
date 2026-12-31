import {
  deleteFavourite,
  getListFavouritesQueryKey,
  reorderFavourites,
  useListFavourites,
} from "@/api/endpoints/favourites/favourites";
import { EntryList } from "@/components/EntryList";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";
import { useEntryList } from "@/hooks/use-entry-list";
import type { Favourite } from "@/models";

export const HobbyScreen = () => {
  const query = useListFavourites();
  const { reorder, remove } = useEntryList<Favourite>({
    queryKey: getListFavouritesQueryKey(),
    sendOrder: (entries) => reorderFavourites({ ids: entries.map(({ id }) => id) }),
    sendDeletion: deleteFavourite,
  });

  return (
    <>
      <PageHeading>{"Hobby"}</PageHeading>
      <p className={"text-[13px] text-muted"}>
        {"趣味ページに表示する「好きなもの」を管理します。並び順は公開ページに反映されます。"}
      </p>
      <QueryResult query={query}>
        {(favourites) => (
          <EntryList
            entries={favourites}
            nameOf={({ name }) => name}
            onReorder={reorder}
            onDelete={remove}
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
        )}
      </QueryResult>
    </>
  );
};
