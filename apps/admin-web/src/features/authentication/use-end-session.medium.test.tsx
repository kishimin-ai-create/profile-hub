import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { useEndSession } from "./use-end-session";
import { startFakeApi } from "@/tests/fake-api";

startFakeApi();

const SignOutButton = () => {
  const { mutate } = useEndSession();
  return (
    <button type={"button"} onClick={() => mutate()}>
      {"Sign out"}
    </button>
  );
};

test("signing out forgets what was loaded", async () => {
  const client = new QueryClient();
  client.setQueryData(["projects"], ["an invented project"]);
  const router = createRouter({ routeTree: createRootRoute({ component: SignOutButton }) });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  );

  await userEvent.click(await screen.findByRole("button"));

  await waitFor(() => {
    expect(client.getQueryData(["projects"])).toBeUndefined();
  });
});
