import { Link, Outlet } from "@tanstack/react-router";
import { Button } from "@/components/Button";
import { useEndSession } from "@/features/authentication/use-end-session";

const menu = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/portfolio", label: "Portfolio" },
  { to: "/profile", label: "Profile" },
  { to: "/hobby", label: "Hobby" },
] as const;

/** The frame of every screen behind the login. On a narrow screen the menu stands on top. */
export const AppLayout = () => {
  const { mutate: signOut, isPending } = useEndSession();

  return (
    <div className={"flex min-h-dvh flex-col md:flex-row"}>
      <header className={"flex shrink-0 flex-col gap-2 bg-ink px-[18px] py-4 md:w-[220px] md:py-7"}>
        <p className={"text-[19px] font-bold text-white"}>{"profile—hub"}</p>
        <p className={"text-[10px] font-bold text-sidebar-label"}>{"ADMIN"}</p>
        <nav aria-label={"メニュー"}>
          <ul className={"flex flex-wrap gap-2 md:flex-col"}>
            {menu.map(({ to, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className={
                    "flex h-11 items-center rounded-[9px] px-3 text-[13px] font-semibold text-sidebar-text aria-[current=page]:bg-accent aria-[current=page]:text-ink"
                  }
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Button
          appearance={"secondary"}
          className={"self-start md:mt-auto"}
          disabled={isPending}
          onClick={() => {
            signOut();
          }}
        >
          {"ログアウト"}
        </Button>
      </header>
      <main className={"flex min-w-0 grow flex-col gap-6 px-5 py-6 md:px-10 md:py-9"}>
        <Outlet />
      </main>
    </div>
  );
};
