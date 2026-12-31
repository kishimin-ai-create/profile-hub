import { createMemoryHistory } from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { App } from "./App";
import { failure, startFakeApi } from "@/tests/fake-api";

const { server, session } = startFakeApi();

const open = (path: string) => {
  const history = createMemoryHistory({ initialEntries: [path] });
  return render(<App history={history} />);
};
const loginHeading = () => screen.findByRole("heading", { name: "管理画面にログイン" });
const heading = (name: string) => screen.findByRole("heading", { name });

describe("without a session", () => {
  test.each(["/", "/dashboard", "/portfolio", "/profile", "/hobby"])(
    "%s leads to the login",
    async (path) => {
      session.isActive = false;

      open(path);

      expect(await loginHeading()).toBeInTheDocument();
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    },
  );
});

describe("with a session", () => {
  test("the dashboard is shown, also after a reload", async () => {
    const { unmount } = open("/");
    expect(await heading("Dashboard")).toBeInTheDocument();
    unmount();

    open("/dashboard");

    expect(await heading("Dashboard")).toBeInTheDocument();
  });

  test("the menu has exactly the four agreed items", async () => {
    open("/portfolio");

    const menu = await screen.findByRole("navigation", { name: "メニュー" });

    expect(
      within(menu)
        .getAllByRole("link")
        .map(({ textContent }) => textContent),
    ).toEqual(["Dashboard", "Portfolio", "Profile", "Hobby"]);
    expect(within(menu).getByRole("link", { current: "page" })).toHaveTextContent("Portfolio");
  });

  test.each([
    ["Portfolio", "Portfolio管理"],
    ["Profile", "Profile"],
    ["Hobby", "Hobby"],
  ])("the menu item %s leads to its screen", async (item, name) => {
    open("/dashboard");

    await userEvent.click(await screen.findByRole("link", { name: item }));

    expect(await heading(name)).toBeInTheDocument();
  });

  test("an ended session leads to the login when another screen is opened", async () => {
    open("/dashboard");
    const profile = await screen.findByRole("link", { name: "Profile" });
    session.isActive = false;

    await userEvent.click(profile);

    expect(await loginHeading()).toBeInTheDocument();
  });

  test("signing out closes every screen", async () => {
    const { unmount } = open("/dashboard");

    await userEvent.click(await screen.findByRole("button", { name: "ログアウト" }));
    expect(await loginHeading()).toBeInTheDocument();
    unmount();
    open("/dashboard");

    expect(await loginHeading()).toBeInTheDocument();
  });

  test("signing out with an ended session leads to the login as well", async () => {
    open("/dashboard");
    const button = await screen.findByRole("button", { name: "ログアウト" });
    session.isActive = false;

    await userEvent.click(button);

    expect(await loginHeading()).toBeInTheDocument();
    expect(screen.queryByText(/サーバーで問題/)).not.toBeInTheDocument();
  });

  test("a failure while signing out is said, and the screen stays", async () => {
    server.use(http.post("*/api/admin/auth/logout", () => failure(500, "unexpected")));
    open("/dashboard");

    await userEvent.click(await screen.findByRole("button", { name: "ログアウト" }));

    expect(await screen.findByText(/サーバーで問題が起きました/)).toBeInTheDocument();
    expect(await heading("Dashboard")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ログアウト" })).toBeEnabled();
  });

  test("an unknown address says so", async () => {
    open("/nowhere");

    expect(await heading("ページが見つかりません")).toBeInTheDocument();
  });
});

test("a screen that cannot ask for the session offers to try again", async () => {
  // The router logs the error, and printing its request crashes under jsdom.
  vi.spyOn(console, "warn").mockReturnValue();
  vi.spyOn(console, "error").mockReturnValue();
  server.use(http.post("*/api/admin/auth/refresh", () => HttpResponse.error(), { once: true }));
  open("/dashboard");
  const retry = await screen.findByRole("button", { name: "もう一度読み込む" });
  expect(screen.getByRole("alert")).toHaveTextContent("サーバーに接続できませんでした");

  await userEvent.click(retry);

  expect(await heading("Dashboard")).toBeInTheDocument();
});
