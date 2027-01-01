import { Link } from "@tanstack/react-router";
import { FavouriteEditor } from "./FavouriteEditor";
import { FavouriteList } from "./FavouriteList";
import { useListFavourites } from "@/api/endpoints/favourites/favourites";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";
import { buttonClass } from "@/utils/button-class";

type HobbyScreenProps = {
  /** The favourite in the editor, or a new one. Nothing means the list. */
  edit: number | "new" | undefined;
};

/** The list of favourites, or the editor for one of them. The address tells which. */
export const HobbyScreen = ({ edit }: HobbyScreenProps) => {
  const query = useListFavourites();

  if (edit === undefined) {
    return (
      <>
        <PageHeading>{"Hobby"}</PageHeading>
        <p className={"text-[13px] text-muted"}>
          {"趣味ページに表示する「好きなもの」を管理します。並び順は公開ページに反映されます。"}
        </p>
        <Link to={"/hobby"} search={{ edit: "new" }} className={`${buttonClass()} self-start`}>
          {"＋ 好きなものを追加"}
        </Link>
        <QueryResult query={query}>
          {(favourites) => <FavouriteList favourites={favourites} />}
        </QueryResult>
      </>
    );
  }
  return (
    <>
      <PageHeading>{edit === "new" ? "好きなものを追加" : "好きなものを編集"}</PageHeading>
      <Link to={"/hobby"} className={"text-sm text-link underline"}>
        {"一覧に戻る"}
      </Link>
      <QueryResult query={query}>
        {(favourites) => {
          const favourite = favourites.find(({ id }) => id === edit);
          return edit !== "new" && favourite === undefined ? (
            <p>{"この好きなものは見つかりません。削除されたかもしれません。"}</p>
          ) : (
            <FavouriteEditor key={edit} favourite={favourite} favourites={favourites} />
          );
        }}
      </QueryResult>
    </>
  );
};
