import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  type RouterHistory,
} from "@tanstack/react-router";
import { z } from "zod";
import { AppLayout } from "./AppLayout";
import { LoadError, NotFound } from "./fallbacks";
import { LoginPage } from "./LoginPage";
import { refreshSession } from "@/api/endpoints/authentication/authentication";
import { Loading } from "@/components/Loading";
import { PageHeading } from "@/components/PageHeading";
import { DashboardScreen } from "@/features/dashboard/DashboardScreen";
import { HobbyScreen } from "@/features/hobby/HobbyScreen";
import { PortfolioScreen } from "@/features/portfolio/PortfolioScreen";
import { ProjectEditorScreen } from "@/features/portfolio/ProjectEditorScreen";
import { isUnauthenticated } from "@/lib/api-error";

/** Asks the API before every screen. Refreshing also keeps the session of a busy person alive. */
const requireSession = async () => {
  try {
    await refreshSession();
  } catch (error) {
    if (isUnauthenticated(error)) {
      redirect({ to: "/login", throw: true });
    }
    throw error;
  }
};

/** Whatever goes wrong here, the login is the right screen. Signing in will tell the reason. */
const skipLogin = async () => {
  try {
    await refreshSession();
  } catch {
    return;
  }
  redirect({ to: "/dashboard", throw: true });
};

const rootRoute = createRootRoute();

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => redirect({ to: "/dashboard" }),
});
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  beforeLoad: skipLogin,
  component: LoginPage,
});

/** Every screen below this route needs a session, so that none of them can forget to ask. */
const protectedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "protected",
  beforeLoad: requireSession,
  component: AppLayout,
});
const dashboardRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/dashboard",
  component: DashboardScreen,
});
const portfolioRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/portfolio",
  component: PortfolioScreen,
});
const newProjectRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/portfolio/new",
  component: () => <ProjectEditorScreen />,
});
const projectRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/portfolio/$id",
  params: {
    parse: ({ id }) => ({ id: Number(id) }),
    stringify: ({ id }) => ({ id: String(id) }),
  },
  component: () => <ProjectEditorScreen id={projectRoute.useParams().id} />,
});
const profileRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/profile",
  component: () => <PageHeading>{"Profile"}</PageHeading>,
});
const hobbyRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/hobby",
  validateSearch: z.object({
    edit: z
      .union([z.literal("new"), z.int()])
      .optional()
      .catch(undefined),
  }),
  component: () => <HobbyScreen edit={hobbyRoute.useSearch().edit} />,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  loginRoute,
  protectedRoute.addChildren([
    dashboardRoute,
    portfolioRoute,
    newProjectRoute,
    projectRoute,
    profileRoute,
    hobbyRoute,
  ]),
]);

export const createAppRouter = (history?: RouterHistory) =>
  createRouter({
    routeTree,
    ...(history && { history }),
    defaultErrorComponent: LoadError,
    defaultNotFoundComponent: NotFound,
    defaultPendingComponent: Loading,
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
