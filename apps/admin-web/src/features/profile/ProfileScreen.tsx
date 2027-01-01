import { Link } from "@tanstack/react-router";
import { LinkList } from "./LinkList";
import { ProfileForm } from "./ProfileForm";
import { SkillList } from "./SkillList";
import { useListLinks } from "@/api/endpoints/links/links";
import { useGetProfile } from "@/api/endpoints/profile/profile";
import { useListSkills } from "@/api/endpoints/skills/skills";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";
import { sections } from "@/lib/sections";
import { buttonClass } from "@/utils/button-class";

/** What the public site tells about the person. */
export const ProfileScreen = () => {
  const profileQuery = useGetProfile();
  const skillQuery = useListSkills();
  const linkQuery = useListLinks();

  return (
    <>
      <PageHeading>{"Profile"}</PageHeading>
      <QueryResult query={profileQuery}>
        {(profile) => <ProfileForm profile={profile} />}
      </QueryResult>

      <section aria-label={"技術スタック"} className={"flex flex-col gap-3"}>
        <h2 className={"text-lg font-bold"}>{"技術スタック"}</h2>
        <Link to={"/profile"} search={{ skill: "new" }} className={`${buttonClass()} self-start`}>
          {"＋ 技術を追加"}
        </Link>
        <QueryResult query={skillQuery}>{(skills) => <SkillList skills={skills} />}</QueryResult>
      </section>

      <section aria-label={"連絡先リンク"} className={"flex flex-col gap-3"}>
        <h2 className={"text-lg font-bold"}>{"連絡先リンク"}</h2>
        <Link to={"/profile"} search={{ link: "new" }} className={`${buttonClass()} self-start`}>
          {"＋ リンクを追加"}
        </Link>
        <QueryResult query={linkQuery}>
          {(links) =>
            sections.map((section) => <LinkList key={section} section={section} links={links} />)
          }
        </QueryResult>
      </section>
    </>
  );
};
