import { Link } from "@tanstack/react-router";
import { FavouriteList } from "./FavouriteList";
import { useListFavourites } from "@/api/endpoints/favourites/favourites";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";
import { buttonClass } from "@/utils/button-class";

export const HobbyScreen = () => {
  const query = useListFavourites();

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
};
