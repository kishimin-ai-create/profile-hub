import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  type RouterHistory,
} from "@tanstack/react-router";
import { AppLayout } from "./AppLayout";
import { LoadError, NotFound } from "./fallbacks";
import { refreshSession } from "@/api/endpoints/authentication/authentication";
import { Loading } from "@/components/Loading";
import { PageHeading } from "@/components/PageHeading";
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

const rootRoute = createRootRoute();

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => redirect({ to: "/dashboard", throw: true }),
});
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: () => <PageHeading>{"管理画面にログイン"}</PageHeading>,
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
  component: () => <PageHeading>{"Dashboard"}</PageHeading>,
});
const portfolioRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/portfolio",
  component: () => <PageHeading>{"Portfolio管理"}</PageHeading>,
});
const profileRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/profile",
  component: () => <PageHeading>{"Profile"}</PageHeading>,
});
const hobbyRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/hobby",
  component: () => <PageHeading>{"Hobby"}</PageHeading>,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  loginRoute,
  protectedRoute.addChildren([dashboardRoute, portfolioRoute, profileRoute, hobbyRoute]),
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
