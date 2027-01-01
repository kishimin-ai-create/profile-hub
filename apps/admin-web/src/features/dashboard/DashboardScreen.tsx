import { Link } from "@tanstack/react-router";
import { recentUpdates } from "./recent-updates";
import { RecentUpdates } from "./RecentUpdates";
import { useListFavourites } from "@/api/endpoints/favourites/favourites";
import { useListProjects } from "@/api/endpoints/projects/projects";
import { PageHeading } from "@/components/PageHeading";
import { QueryResult } from "@/components/QueryResult";
import { Stats } from "@/components/Stats";

const actions = [
  { to: "/portfolio", label: "作品を管理する" },
  { to: "/profile", label: "プロフィールを管理する" },
  { to: "/hobby", label: "好きなものを管理する" },
] as const;

export const DashboardScreen = () => {
  const projectQuery = useListProjects();
  const favouriteQuery = useListFavourites();

  return (
    <>
      <PageHeading>{"Dashboard"}</PageHeading>
      <QueryResult query={projectQuery}>
        {(projects) => (
          <QueryResult query={favouriteQuery}>
            {(favourites) => (
              <>
                <Stats
                  values={{
                    "Engineering の作品": projects.filter(
                      ({ section }) => section === "engineering",
                    ).length,
                    "Hobby の作品": projects.filter(({ section }) => section === "hobby").length,
                    好きなもの: favourites.length,
                  }}
                />
                <RecentUpdates updates={recentUpdates(projects, favourites)} />
              </>
            )}
          </QueryResult>
        )}
      </QueryResult>
      <section aria-label={"クイック操作"} className={"flex flex-col gap-3"}>
        <h2 className={"text-lg font-bold"}>{"クイック操作"}</h2>
        <ul className={"flex flex-wrap gap-2"}>
          {actions.map(({ to, label }) => (
            <li key={to}>
              <Link
                to={to}
                className={
                  "flex min-h-11 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-ink"
                }
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
};
