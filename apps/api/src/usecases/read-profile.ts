import { type LinkRepository, type ProfileRepository, type SkillRepository } from "./content";

type Repositories = Readonly<{
  profile: ProfileRepository;
  skills: SkillRepository;
  links: LinkRepository;
}>;

/** Everything about the person. The links are apart, so that a page gets only its own section. */
export const readPublicProfile = async ({ profile, skills, links }: Repositories) => {
  const [person = null, stack, engineering, hobby] = await Promise.all([
    profile.read(),
    skills.list(),
    links.list("engineering"),
    links.list("hobby"),
  ]);
  return { profile: person, skills: stack, links: { engineering, hobby } };
};
