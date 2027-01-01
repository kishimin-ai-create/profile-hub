import { useSearch } from "@tanstack/react-router";
import { FavouriteEditorScreen } from "@/features/hobby/FavouriteEditorScreen";
import { HobbyScreen } from "@/features/hobby/HobbyScreen";
import { LinkEditorScreen } from "@/features/profile/LinkEditorScreen";
import { ProfileScreen } from "@/features/profile/ProfileScreen";
import { SkillEditorScreen } from "@/features/profile/SkillEditorScreen";

/** The favourites, or the editor that the address names. */
export const HobbyRoute = () => {
  // Stryker disable next-line ObjectLiteral: `from` only names the types of the route it is in.
  const { edit } = useSearch({ from: "/protected/hobby" });
  return edit === undefined ? <HobbyScreen /> : <FavouriteEditorScreen id={edit} />;
};

/** The profile, or the editor that the address names. */
export const ProfileRoute = () => {
  // Stryker disable next-line ObjectLiteral: `from` only names the types of the route it is in.
  const { skill, link } = useSearch({ from: "/protected/profile" });
  if (skill !== undefined) {
    return <SkillEditorScreen id={skill} />;
  }
  return link === undefined ? <ProfileScreen /> : <LinkEditorScreen id={link} />;
};
