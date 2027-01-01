import { Link } from "@tanstack/react-router";
import { FavouriteEditor } from "./FavouriteEditor";
import { useListFavourites } from "@/api/endpoints/favourites/favourites";
import { EntryEditorPage } from "@/components/EntryEditorPage";

type FavouriteEditorScreenProps = { id: number | "new" };

export const FavouriteEditorScreen = ({ id }: FavouriteEditorScreenProps) => {
  const query = useListFavourites();

  return (
    <EntryEditorPage
      noun={"好きなもの"}
      id={id}
      query={query}
      back={
        <Link to={"/hobby"} className={"text-sm text-link underline"}>
          {"一覧に戻る"}
        </Link>
      }
    >
      {(favourite, favourites) => <FavouriteEditor favourite={favourite} favourites={favourites} />}
    </EntryEditorPage>
  );
};
