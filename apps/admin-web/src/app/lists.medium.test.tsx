import { createMemoryHistory } from "@tanstack/react-router";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http } from "msw";
import { describe, expect, test } from "vitest";
import { App } from "./App";
import { failure, startFakeApi } from "@/tests/fake-api";
import { aFavourite, aProject, fakeCollection } from "@/tests/fake-content";

const { server } = startFakeApi();

const open = (
  path: string,
  projects = [aProject({ id: 1 })],
  favourites = [aFavourite({ id: 1 })],
) => {
  const portfolio = fakeCollection("portfolio", projects);
  const hobby = fakeCollection("favourites", favourites);
  server.use(...portfolio.handlers, ...hobby.handlers);
  render(<App history={createMemoryHistory({ initialEntries: [path] })} />);
  return { portfolio: portfolio.state, hobby: hobby.state };
};

const rowsOf = (region: HTMLElement) =>
  within(region)
    .getAllByRole("listitem")
    .map(({ textContent }) => /(Project|Favourite) \d/.exec(String(textContent))?.[0]);
const region = (name: string) => screen.findByRole("region", { name });
const press = async (name: string) => {
  await userEvent.click(await screen.findByRole("button", { name }));
};

const both = [
  aProject({ id: 1, repositoryUrl: "https://example.com/code" }),
  aProject({ id: 2, demoUrl: "https://example.com/demo" }),
  aProject({ id: 3, section: "hobby", imageUrl: "https://example.com/image.png" }),
  aProject({ id: 4, section: "hobby" }),
];

describe("the list of projects", () => {
  test("shows the projects of both sections, each with its section", async () => {
    open("/portfolio", both);

    const engineering = within(await region("Engineering")).getAllByRole("listitem");
    const hobby = within(await region("Hobby")).getAllByRole("listitem");

    expect(engineering).toHaveLength(2);
    expect(engineering[0]).toHaveTextContent(/Project 1TypeScript · HonoEngineering/);
    expect(hobby).toHaveLength(2);
    expect(hobby[0]).toHaveTextContent(/Project 3TypeScript · HonoHobby/);
  });

  test("counts what it shows, and shows only the chosen section", async () => {
    open("/portfolio", both);
    const numbers = () => screen.getAllByRole("definition").map(({ textContent }) => textContent);
    await region("Hobby");
    const all = numbers();

    await press("Hobby");

    expect(all).toEqual(["4", "2", "1"]);
    expect(numbers()).toEqual(["2", "0", "1"]);
    expect(rowsOf(await region("Hobby"))).toEqual(["Project 3", "Project 4"]);
    expect(screen.queryByRole("region", { name: "Engineering" })).not.toBeInTheDocument();
    const filter = within(screen.getByRole("group", { name: "分野で絞り込む" }));
    expect(filter.getAllByRole("button", { pressed: true })).toEqual([
      filter.getByRole("button", { name: "Hobby" }),
    ]);

    await press("すべて");
    expect(filter.getByRole("button", { pressed: true })).toHaveTextContent("すべて");
    expect(await region("Engineering")).toBeInTheDocument();
  });

  test("moves a project within its section and leaves the other one alone", async () => {
    const { portfolio } = open("/portfolio", both);

    await press("「Project 2」を 1 つ上へ");

    await waitFor(async () => {
      expect(rowsOf(await region("Engineering"))).toEqual(["Project 2", "Project 1"]);
    });
    expect(rowsOf(await region("Hobby"))).toEqual(["Project 3", "Project 4"]);
    expect(screen.getByText("「Project 2」を上に移動しました。")).toBeInTheDocument();
    await waitFor(() => {
      expect(portfolio.orders).toEqual([{ section: "engineering", ids: [2, 1] }]);
    });
  });

  test("goes back to the saved order when moving fails", async () => {
    open("/portfolio", both);
    server.use(http.patch("*/api/admin/portfolio/order", () => failure(500, "unexpected")));

    await press("「Project 1」を 1 つ下へ");

    expect(await screen.findByText(/サーバーで問題が起きました/)).toBeInTheDocument();
    await waitFor(async () => {
      expect(rowsOf(await region("Engineering"))).toEqual(["Project 1", "Project 2"]);
    });
  });
});

describe("a list", () => {
  const three = [1, 2, 3].map((id) => aFavourite({ id }));

  test("can be put in order with the keyboard alone, which stays on the button", async () => {
    open("/hobby", [], three);
    const down = await screen.findByRole("button", { name: "「Favourite 1」を 1 つ下へ" });
    down.focus();

    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(rowsOf(screen.getByRole("main"))).toEqual([
        "Favourite 2",
        "Favourite 1",
        "Favourite 3",
      ]);
    });
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(rowsOf(screen.getByRole("main"))).toEqual([
        "Favourite 2",
        "Favourite 3",
        "Favourite 1",
      ]);
    });
    await userEvent.keyboard("{Enter}");

    expect(screen.getByRole("button", { name: "「Favourite 1」を 1 つ下へ" })).toHaveFocus();
    expect(rowsOf(screen.getByRole("main"))).toEqual(["Favourite 2", "Favourite 3", "Favourite 1"]);
  });

  test("sends quick moves one after the other, and the last order stays", async () => {
    const { hobby } = open("/hobby", [], three);
    server.use(
      http.patch("*/api/admin/favourites/order", async () => {
        await delay(60);
        return undefined;
      }),
    );
    const down = await screen.findByRole("button", { name: "「Favourite 1」を 1 つ下へ" });

    await userEvent.click(down);
    await waitFor(() => {
      expect(rowsOf(screen.getByRole("main"))[0]).toBe("Favourite 2");
    });
    await userEvent.click(down);

    await waitFor(() => {
      expect(hobby.orders).toEqual([{ ids: [2, 1, 3] }, { ids: [2, 3, 1] }]);
    });
    expect(rowsOf(screen.getByRole("main"))).toEqual(["Favourite 2", "Favourite 3", "Favourite 1"]);
  });

  test("deletes only after a confirmation that says it is for good", async () => {
    open("/hobby", [], three);

    await press("「Favourite 2」を削除");
    const question = await screen.findByRole("alertdialog");
    expect(question).toHaveAccessibleDescription("削除すると元に戻せません。");
    await press("キャンセル");
    expect(rowsOf(screen.getByRole("main"))).toHaveLength(3);

    await press("「Favourite 2」を削除");
    await press("削除する");
    await waitFor(() => {
      expect(rowsOf(screen.getByRole("main"))).toEqual(["Favourite 1", "Favourite 3"]);
    });
  });

  test("shows where a favourite leads, in a new tab", async () => {
    open("/hobby", []);

    const link = await screen.findByRole("link", { name: "https://example.com/1" });

    expect(link).toHaveAttribute("href", "https://example.com/1");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  test.each([
    ["/portfolio", 2],
    ["/hobby", 1],
  ])("that is empty says so on %s", async (path, lists) => {
    open(path, [], []);

    expect(await screen.findAllByText("まだ何も登録されていません。")).toHaveLength(lists);
  });

  test("that cannot be loaded offers to try again", async () => {
    open("/hobby");
    server.use(http.get("*/api/admin/favourites", () => failure(404, "not_found"), { once: true }));

    await press("もう一度読み込む");

    expect(rowsOf(await screen.findByRole("main"))).toEqual(["Favourite 1"]);
  });
});

describe("the dashboard", () => {
  test("counts the content and shows the five latest updates, newest first", async () => {
    const day = (date: number) => ({ updatedAt: `2026-01-0${date}T00:00:00.000Z` });
    open(
      "/dashboard",
      [
        aProject({ id: 1, ...day(1) }),
        aProject({ id: 2, ...day(5) }),
        aProject({ id: 3, section: "hobby", ...day(3) }),
      ],
      [1, 2, 3].map((id) => aFavourite({ id, ...day(id * 2) })),
    );

    const updates = within(await region("最近の更新")).getAllByRole("listitem");

    expect(updates.map(({ textContent }) => textContent)).toEqual([
      expect.stringMatching(/^Favourite 3好きなもの・2026\/01\/06/),
      expect.stringMatching(/^Project 2Engineering の作品・2026\/01\/05/),
      expect.stringMatching(/^Favourite 2/),
      expect.stringMatching(/^Project 3Hobby の作品/),
      expect.stringMatching(/^Favourite 1/),
    ]);
    expect(screen.getAllByRole("definition").map(({ textContent }) => textContent)).toEqual([
      "2",
      "1",
      "3",
    ]);
  });

  test("says when there is nothing yet", async () => {
    open("/dashboard", [], []);

    expect(await region("最近の更新")).toHaveTextContent("まだ何も登録されていません。");
  });

  test("leads to what the administrator does most", async () => {
    open("/dashboard");

    const links = within(await region("クイック操作")).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/portfolio",
      "/profile",
      "/hobby",
    ]);
  });

  test("waits for the content", async () => {
    open("/dashboard");
    server.use(http.get("*/api/admin/portfolio", () => delay("infinite")));

    expect(await screen.findByRole("status")).toHaveTextContent("読み込んでいます…");
  });
});
