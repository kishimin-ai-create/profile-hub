import {
  createBrowserHistory,
  createMemoryHistory,
  type RouterHistory,
} from "@tanstack/react-router";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http } from "msw";
import { describe, expect, test } from "vitest";
import { App } from "./App";
import { deferred } from "@/tests/deferred";
import { failure, startFakeApi } from "@/tests/fake-api";
import { aFavourite, aProject, fakeCollection } from "@/tests/fake-content";

const { server } = startFakeApi();

const projects = [
  aProject({ id: 1, repositoryUrl: "https://example.com/code" }),
  aProject({ id: 2, section: "hobby", displayOrder: 7 }),
];

const open = (
  path: string,
  history: RouterHistory = createMemoryHistory({ initialEntries: [path] }),
) => {
  const portfolio = fakeCollection("portfolio", projects);
  const hobby = fakeCollection("favourites", [
    aFavourite({ id: 1, displayOrder: 4 }),
    aFavourite({ id: 2, displayOrder: 2 }),
  ]);
  server.use(...portfolio.handlers, ...hobby.handlers);
  const view = render(<App history={history} />);
  return { ...view, portfolio: portfolio.state, hobby: hobby.state };
};
const heading = (name: string) => screen.findByRole("heading", { name });
const field = (label: string | RegExp) => screen.findByLabelText(label);
const press = async (name: string) => {
  await userEvent.click(await screen.findByRole("button", { name }));
};
const follow = async (name: string) => {
  await userEvent.click(await screen.findByRole("link", { name }));
};
const write = async (label: string | RegExp, text: string) => {
  const control = await field(label);
  await userEvent.clear(control);
  await userEvent.type(control, text);
};

describe("a new project", () => {
  const fillIn = async () => {
    await write("名前", " Sample Garden ");
    await write("概要", "Invented.");
    await write(/Technologies/, "React, Hono、 , TypeScript");
  };

  test("is saved as the last one of its section and appears in the list", async () => {
    const { portfolio } = open("/portfolio");
    await follow("＋ 新しいPortfolio");
    expect(await heading("Portfolioを追加")).toBeInTheDocument();
    expect(await field(/Technologies/)).toHaveValue("");
    await fillIn();
    await userEvent.selectOptions(await field("分野"), "Hobby");
    await write("Demo URL", "https://example.com/demo");

    await press("保存する");

    expect(await heading("Portfolio管理")).toBeInTheDocument();
    expect(await screen.findByText("Sample Garden")).toBeInTheDocument();
    expect(screen.getByText("保存しました。")).toBeInTheDocument();
    expect(portfolio.entries.at(-1)).toEqual({
      id: 102,
      section: "hobby",
      name: "Sample Garden",
      summary: "Invented.",
      technologies: ["React", "Hono", "TypeScript"],
      repositoryUrl: null,
      demoUrl: "https://example.com/demo",
      imageUrl: null,
      displayOrder: 8,
    });
  });

  test("needs a section", async () => {
    const { portfolio } = open("/portfolio/new");
    await fillIn();

    await press("保存する");

    expect(await field("分野")).toHaveAccessibleDescription("分野を選んでください。");
    expect(portfolio.entries).toHaveLength(2);
  });

  test.each(["Repository URL", "Demo URL", "Image URL"])(
    "with an invalid %s explains it at that field and is not saved",
    async (label) => {
      const { portfolio } = open("/portfolio/new");
      await fillIn();
      await userEvent.selectOptions(await field("分野"), "Engineering");
      await write(label, "javascript:alert(1)");

      await press("保存する");

      expect(await field(label)).toHaveAccessibleDescription(
        "http:// または https:// で始まる URL を入力してください。",
      );
      expect(screen.getAllByRole("alert")).toHaveLength(1);
      expect(portfolio.entries).toHaveLength(2);
    },
  );

  test("is saved only once, however often the button is pressed", async () => {
    const { portfolio } = open("/portfolio/new");
    server.use(
      http.post("*/api/admin/portfolio", async () => {
        await delay(50);
        return undefined;
      }),
    );
    await fillIn();
    await userEvent.selectOptions(await field("分野"), "Engineering");

    await userEvent.tripleClick(screen.getByRole("button", { name: "保存する" }));
    await press("保存しています…");

    expect(await heading("Portfolio管理")).toBeInTheDocument();
    expect(portfolio.entries).toHaveLength(3);
    expect(portfolio.entries.at(-1)).toMatchObject({ section: "engineering", displayOrder: 2 });
  });
});

describe("an existing project", () => {
  test("opens with its content, and keeps its place when it is changed", async () => {
    const { portfolio } = open("/portfolio");
    await follow("「Project 1」を編集");
    expect(await field("分野")).toHaveDisplayValue("Engineering");
    expect(await field("概要")).toHaveValue("Invented.");
    expect(await field("Repository URL")).toHaveValue("https://example.com/code");
    expect(await field("Demo URL")).toHaveValue("");
    expect(await field(/Technologies/)).toHaveValue("TypeScript, Hono");

    await write("名前", "New name");
    await press("保存する");

    expect(await screen.findByText("New name")).toBeInTheDocument();
    expect(portfolio.entries[0]).toEqual({ ...projects[0], name: "New name" });
  });

  test("keeps technologies with a comma when only something else is changed", async () => {
    const technologies = ["Sample, Inc. SDK", "React"];
    const portfolio = fakeCollection("portfolio", [aProject({ id: 1, technologies })]);
    open("/portfolio/1");
    server.use(...portfolio.handlers);
    await write("名前", "New name");

    await press("保存する");

    expect(await screen.findByText("New name")).toBeInTheDocument();
    expect(portfolio.state.entries[0]).toMatchObject({ technologies });
  });

  test("comes last when it moves to the other section", async () => {
    const { portfolio } = open("/portfolio/1");

    await userEvent.selectOptions(await field("分野"), "Hobby");
    await press("保存する");

    expect(await heading("Portfolio管理")).toBeInTheDocument();
    expect(portfolio.entries[0]).toMatchObject({ id: 1, section: "hobby", displayOrder: 8 });
  });

  test.each(["/portfolio/99", "/portfolio/x"])(
    "that does not exist says so, on %s",
    async (path) => {
      open(path);

      expect(await screen.findByText(/このPortfolioは見つかりません/)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "保存する" })).not.toBeInTheDocument();
    },
  );

  test("keeps the input and shows what the API refused", async () => {
    open("/portfolio/1");
    server.use(
      http.put("*/api/admin/portfolio/1", () => failure(400, "invalid_input", ["technologies.0"])),
    );
    await write("名前", "New name");

    await press("保存する");

    await waitFor(async () => {
      expect(await field(/Technologies/)).toHaveAccessibleDescription(/保存できません/);
    });
    expect(await field("名前")).toHaveValue("New name");
    expect(await heading("Portfolioを編集")).toBeInTheDocument();
  });

  test("keeps the input when the session has ended", async () => {
    open("/portfolio/1");
    server.use(http.put("*/api/admin/portfolio/1", () => failure(401, "unauthenticated")));
    await write("名前", "New name");

    await press("保存する");

    expect(await screen.findByText(/ログインの期限が切れました/)).toBeInTheDocument();
    expect(await field("名前")).toHaveValue("New name");
  });

  test("says above the form when the server has a problem, and can be saved again", async () => {
    open("/portfolio/1");
    server.use(http.put("*/api/admin/portfolio/1", () => failure(500, "unexpected")));
    await write("名前", "New name");

    await press("保存する");

    expect(await screen.findAllByText(/サーバーで問題が起きました/)).toHaveLength(1);
    expect(screen.getByRole("button", { name: "保存する" })).toBeEnabled();
    expect(await field("名前")).toBeEnabled();
  });
});

describe("going back to another entry", () => {
  test.each([
    ["/portfolio/1", "/portfolio/2", "Project 1", "Project 2"],
    ["/hobby?edit=1", "/hobby?edit=2", "Favourite 1", "Favourite 2"],
  ])("from %s shows that entry, not the last one", async (one, other, name, otherName) => {
    const history = createMemoryHistory({ initialEntries: [one, other] });
    open(other, history);
    expect(await field("名前")).toHaveValue(otherName);

    act(() => {
      history.back();
    });

    await waitFor(async () => {
      expect(await field("名前")).toHaveValue(name);
    });
  });
});

describe("while a project is saved", () => {
  const openWhileSaving = async () => {
    const answer = deferred<undefined>();
    const { portfolio } = open("/portfolio/1");
    server.use(http.put("*/api/admin/portfolio/1", () => answer.promise));
    await write("名前", "New name");
    await press("保存する");
    return { portfolio, answer };
  };

  test("nothing can be typed that would get lost, and the page is never sent", async () => {
    const sent: boolean[] = [];
    const listen = (event: Event) => void sent.push(!event.defaultPrevented);
    window.addEventListener("submit", listen);
    await openWhileSaving();

    await press("保存しています…");
    window.removeEventListener("submit", listen);

    expect(await field("名前")).toBeDisabled();
    expect(sent).toEqual([false, false]);
  });

  test("whoever leaves is not brought back", async () => {
    const { portfolio, answer } = await openWhileSaving();
    await follow("Hobby");
    await press("変更を破棄する");
    expect(await heading("Hobby")).toBeInTheDocument();

    // A notification of an earlier test may still be there.
    const before = screen.queryAllByText("保存しました。").length;
    answer.resolve(undefined);

    await waitFor(() => {
      expect(screen.queryAllByText("保存しました。").length).toBeGreaterThan(before);
    });
    expect(portfolio.entries[0]).toMatchObject({ name: "New name" });
    // Long enough for the way back that must not happen.
    await act(() => delay(100));
    expect(screen.queryByRole("heading", { name: "Portfolio管理" })).not.toBeInTheDocument();
  });

  test("an editor that was opened meanwhile stays open", async () => {
    const { answer } = await openWhileSaving();
    await follow("一覧に戻る");
    await press("変更を破棄する");
    await follow("「Project 1」を編集");
    await write("名前", "Another name");

    answer.resolve(undefined);

    await waitFor(async () => {
      expect(await screen.findAllByText("保存しました。")).not.toHaveLength(0);
    });
    // Long enough for the way back that must not happen.
    await act(() => delay(100));
    expect(await field("名前")).toHaveValue("Another name");
  });
});

describe("unsaved changes", () => {
  test("are announced, and leaving asks before they get lost", async () => {
    open("/portfolio/1");
    expect(await field("名前")).toBeInTheDocument();
    expect(screen.queryByText("未保存の変更があります")).not.toBeInTheDocument();
    await write("名前", "New name");
    expect(screen.getByText("未保存の変更があります")).toBeInTheDocument();

    await follow("Hobby");
    expect(await screen.findByRole("alertdialog")).toHaveAccessibleName(
      "保存していない変更があります",
    );
    await press("編集を続ける");
    expect(await field("名前")).toHaveValue("New name");

    await follow("Hobby");
    await press("変更を破棄する");
    expect(await heading("Hobby")).toBeInTheDocument();
  });

  test("do not exist before something is changed", async () => {
    open("/portfolio/1");
    await field("名前");

    await follow("一覧に戻る");

    expect(await heading("Portfolio管理")).toBeInTheDocument();
  });

  test("also make the browser ask before the page is closed", async () => {
    window.history.replaceState(undefined, "", "/portfolio/1");
    const history = createBrowserHistory();
    open("/portfolio/1", history);
    await field("名前");
    const close = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    const before = close();

    await write("名前", "New name");

    expect([before, close()]).toEqual([false, true]);
    history.destroy();
  });
});

describe("a favourite", () => {
  test("is added as the last one and appears in the list", async () => {
    const { hobby } = open("/hobby");
    await follow("＋ 好きなものを追加");
    expect(await heading("好きなものを追加")).toBeInTheDocument();
    await write("名前", "Tea");
    await write("説明", "Warm.");
    await write("リンク", "https://example.com/tea");

    await press("保存する");

    expect(await heading("Hobby")).toBeInTheDocument();
    expect(await screen.findByText("Tea")).toBeInTheDocument();
    expect(hobby.entries.at(-1)).toMatchObject({ name: "Tea", displayOrder: 5 });
  });

  test("opens with its content and keeps its place when it is changed", async () => {
    const { hobby } = open("/hobby");
    await follow("「Favourite 1」を編集");
    expect(await heading("好きなものを編集")).toBeInTheDocument();
    expect(await field("リンク")).toHaveValue("https://example.com/1");
    expect(await field("説明")).toHaveValue("Invented.");

    await write("説明", "New words.");
    await press("保存する");

    expect(await screen.findByText("New words.")).toBeInTheDocument();
    expect(hobby.entries[0]).toMatchObject({ id: 1, description: "New words.", displayOrder: 4 });
  });

  test("needs every field", async () => {
    open("/hobby?edit=new");

    await press("保存する");

    expect(await field("名前")).toHaveAccessibleDescription("名前を入力してください。");
    expect(await field("説明")).toHaveAccessibleDescription("説明を入力してください。");
    expect(await field("リンク")).toHaveAccessibleDescription(/URL を入力してください/);
  });

  test("that does not exist says so", async () => {
    open("/hobby?edit=99");

    expect(await screen.findByText(/この好きなものは見つかりません/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "保存する" })).not.toBeInTheDocument();
  });

  test("an address that makes no sense shows the list", async () => {
    open("/hobby?edit=x");

    expect(await heading("Hobby")).toBeInTheDocument();
  });
});
