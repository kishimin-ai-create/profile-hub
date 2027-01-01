import { createMemoryHistory } from "@tanstack/react-router";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, test } from "vitest";
import { App } from "./App";
import type { Profile } from "@/models";
import { startFakeApi } from "@/tests/fake-api";
import { aLink, aSkill, fakeCollection } from "@/tests/fake-content";

const { server } = startFakeApi();

const profile: Profile = {
  name: "Hanako Sample",
  title: "Engineer",
  bio: "An invented person.",
  avatar: "https://example.com/avatar.png",
};

const open = (path = "/profile") => {
  const saved: Profile[] = [];
  const skills = fakeCollection("skills", [aSkill({ id: 1 }), aSkill({ id: 2 })]);
  const links = fakeCollection("links", [
    aLink({ id: 1 }),
    aLink({ id: 2, section: "hobby", kind: "x", displayOrder: 6 }),
  ]);
  server.use(
    ...skills.handlers,
    ...links.handlers,
    http.get("*/api/admin/profile", () => HttpResponse.json(saved.at(-1) ?? profile)),
    http.put("*/api/admin/profile", async ({ request }) => {
      saved.push((await request.json()) as Profile);
      return HttpResponse.json(saved.at(-1));
    }),
  );
  render(<App history={createMemoryHistory({ initialEntries: [path] })} />);
  return { saved, skills: skills.state, links: links.state };
};

const region = (name: string) => screen.findByRole("region", { name });
const field = (label: string) => screen.findByLabelText(label);
const press = async (name: string) => {
  await userEvent.click(await screen.findByRole("button", { name }));
};
const follow = async (name: string) => {
  await userEvent.click(await screen.findByRole("link", { name }));
};
const write = async (label: string, text: string) => {
  const control = await field(label);
  await userEvent.clear(control);
  await userEvent.type(control, text);
};
const rowsOf = async (name: string) =>
  within(await region(name))
    .queryAllByRole("listitem")
    .map(({ textContent }) => textContent);

describe("the profile", () => {
  test("is changed in place, and can be changed again", async () => {
    const { saved } = open();
    expect(await field("肩書き")).toHaveValue("Engineer");

    await write("自己紹介", "A new introduction.");
    await press("保存する");
    await waitFor(() => {
      expect(screen.queryByText("未保存の変更があります")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "保存する" })).toHaveFocus();
    await write("名前", "Taro Sample");
    await press("保存する");

    await waitFor(() => {
      expect(saved).toEqual([
        { ...profile, bio: "A new introduction." },
        { ...profile, bio: "A new introduction.", name: "Taro Sample" },
      ]);
    });
  });

  test("starts empty before it was ever saved, and needs every field", async () => {
    const { saved } = open();
    server.use(http.get("*/api/admin/profile", () => HttpResponse.json(null)));

    await press("保存する");

    expect(await field("名前")).toHaveAccessibleDescription("名前を入力してください。");
    expect(await field("肩書き")).toHaveAccessibleDescription("肩書きを入力してください。");
    expect(await field("自己紹介")).toHaveAccessibleDescription("自己紹介を入力してください。");
    expect(await field("アイコン画像の URL")).toHaveAccessibleDescription(/URL を入力してください/);
    expect(saved).toEqual([]);
  });
});

describe("the skills", () => {
  test("a new one comes last and can be moved to the top", async () => {
    const { skills } = open();
    await follow("＋ 技術を追加");
    await write("名前", "Hono");
    await press("保存する");
    await waitFor(async () => {
      expect(await rowsOf("技術スタック")).toHaveLength(3);
    });
    expect(skills.entries.at(-1)).toMatchObject({ name: "Hono", displayOrder: 3 });

    await press("「Hono」を 1 つ上へ");
    await press("「Hono」を 1 つ上へ");

    await waitFor(async () => {
      expect((await rowsOf("技術スタック"))[0]).toMatch(/^Hono/);
    });
    await waitFor(() => {
      expect(skills.orders.at(-1)).toEqual({ ids: [102, 1, 2] });
    });
  });

  test("are changed in place, and deleted after a confirmation", async () => {
    const { skills } = open();
    await follow("「Skill 1」を編集");
    expect(await field("名前")).toHaveValue("Skill 1");
    await write("名前", "React");
    await press("保存する");
    await press("「Skill 2」を削除");
    expect(await screen.findByRole("alertdialog")).toHaveAccessibleDescription(
      "削除すると元に戻せません。",
    );
    await press("削除する");

    await waitFor(() => {
      expect(skills.entries).toEqual([aSkill({ id: 1, name: "React" })]);
    });
  });
});

describe("the links", () => {
  test("show their section and their kind, apart for each section", async () => {
    open();

    expect(await rowsOf("Engineering のリンク")).toEqual([
      expect.stringMatching(/^GitHubhttps:\/\/example.com\/1Engineering/),
    ]);
    expect(await rowsOf("Hobby のリンク")).toEqual([
      expect.stringMatching(/^Xhttps:\/\/example.com\/2Hobby/),
    ]);
  });

  test("a new one is saved as the last one of its section", async () => {
    const { links } = open();
    await follow("＋ リンクを追加");
    await userEvent.selectOptions(await field("分野"), "Hobby");
    await userEvent.selectOptions(await field("種類"), "メール");
    await write("URL", "mailto:hello@example.com");

    await press("保存する");

    await waitFor(async () => {
      expect(await rowsOf("Hobby のリンク")).toHaveLength(2);
    });
    expect(await rowsOf("Engineering のリンク")).toHaveLength(1);
    expect(links.entries.at(-1)).toEqual({
      id: 102,
      section: "hobby",
      kind: "email",
      url: "mailto:hello@example.com",
      displayOrder: 7,
    });
  });

  test("keep their place when they are changed, and come last in another section", async () => {
    const { links } = open();
    await follow("「X https://example.com/2」を編集");
    expect(await field("種類")).toHaveDisplayValue("X");
    await write("URL", "https://example.com/new");
    await press("保存する");
    await follow("「X https://example.com/new」を編集");
    expect(links.entries[1]).toMatchObject({ url: "https://example.com/new", displayOrder: 6 });

    await userEvent.selectOptions(await field("分野"), "Engineering");
    await press("保存する");

    await waitFor(() => {
      expect(links.entries[1]).toMatchObject({ section: "engineering", displayOrder: 2 });
    });
  });

  test("are moved and deleted within their section", async () => {
    const { links } = open();
    await press("「GitHub https://example.com/1」を削除");
    await press("削除する");
    await waitFor(() => {
      expect(links.entries).toHaveLength(1);
    });
    links.entries.push(aLink({ id: 3, section: "hobby", kind: "x" }));
    await follow("＋ リンクを追加");
    await follow("Profile に戻る");

    await press("「X https://example.com/3」を 1 つ上へ");

    await waitFor(() => {
      expect(links.orders).toEqual([{ section: "hobby", ids: [3, 2] }]);
    });
  });

  test.each([
    ["GitHub", "MAILTO:hello@example.com", "mailto: は、種類がメールのときだけ使えます。"],
    ["メール", "hello@example.com", /正しい宛先を入力してください/],
    ["メール", "mailto:hello", /正しい宛先を入力してください/],
    ["X", "javascript:alert(1)", /正しい宛先を入力してください/],
  ])("explain at the field why %s cannot lead to %s", async (kind, url, reason) => {
    const { links } = open("/profile?link=new");
    await userEvent.selectOptions(await field("分野"), "Engineering");
    await userEvent.selectOptions(await field("種類"), kind);
    await write("URL", url);

    await press("保存する");

    expect(await field("URL")).toHaveAccessibleDescription(reason);
    expect(links.entries).toHaveLength(2);
  });

  test("need a section and a kind", async () => {
    open("/profile?link=new");

    await press("保存する");

    expect(await field("分野")).toHaveAccessibleDescription("分野を選んでください。");
    expect(await field("種類")).toHaveAccessibleDescription("種類を選んでください。");
  });
});

test("there is no editor for settings, a career or announcements", async () => {
  open();
  await region("Hobby のリンク");

  const headings = screen.getAllByRole("heading").map(({ textContent }) => textContent);

  expect(headings).toEqual(["Profile", "技術スタック", "連絡先リンク", "Engineering", "Hobby"]);
});

test("an address that makes no sense shows the profile", async () => {
  open("/profile?skill=x&link=1.5");

  expect(await field("肩書き")).toHaveValue("Engineer");
});
