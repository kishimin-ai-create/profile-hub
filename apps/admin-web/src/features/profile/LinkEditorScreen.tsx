import { Link } from "@tanstack/react-router";
import { LinkEditor } from "./LinkEditor";
import { useListLinks } from "@/api/endpoints/links/links";
import { EntryEditorPage } from "@/components/EntryEditorPage";

type LinkEditorScreenProps = { id: number | "new" };

export const LinkEditorScreen = ({ id }: LinkEditorScreenProps) => {
  const query = useListLinks();

  return (
    <EntryEditorPage
      noun={"リンク"}
      id={id}
      query={query}
      back={
        <Link to={"/profile"} className={"text-sm text-link underline"}>
          {"Profile に戻る"}
        </Link>
      }
    >
      {(link, links) => <LinkEditor link={link} links={links} />}
    </EntryEditorPage>
  );
};
