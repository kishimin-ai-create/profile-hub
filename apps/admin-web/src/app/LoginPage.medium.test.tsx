import { createMemoryHistory } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test } from "vitest";
import { App } from "./App";
import { administrator, failure, startFakeApi } from "@/tests/fake-api";

const { server, session, signIns } = startFakeApi();
const { email, password } = administrator;

const openLogin = async () => {
  render(<App history={createMemoryHistory({ initialEntries: ["/login"] })} />);
  const fields = {
    email: await screen.findByLabelText("メールアドレス"),
    password: screen.getByLabelText("パスワード"),
  };
  return { ...fields, button: screen.getByRole("button", { name: "ログイン" }) };
};
const dashboard = () => screen.findByRole("heading", { name: "Dashboard" });

beforeEach(() => {
  session.isActive = false;
});

describe("the login", () => {
  test("leads to the dashboard with the correct credentials, and never sends the password", async () => {
    const form = await openLogin();

    await userEvent.type(form.email, ` ${email} `);
    await userEvent.type(form.password, password);
    await userEvent.click(form.button);

    expect(await dashboard()).toBeInTheDocument();
    expect(JSON.stringify(signIns)).not.toContain(password);
  });

  test("hides the password and works with a password manager", async () => {
    const form = await openLogin();

    expect(form.email).toHaveAttribute("autocomplete", "username");
    expect(form.password).toHaveAttribute("autocomplete", "current-password");
    expect(form.password).toHaveAttribute("type", "password");
  });

  test("works with the keyboard alone", async () => {
    await openLogin();

    await userEvent.tab();
    await userEvent.keyboard(email);
    await userEvent.tab();
    await userEvent.keyboard(`${password}{Enter}`);

    expect(await dashboard()).toBeInTheDocument();
  });

  test("is skipped when the administrator is signed in", async () => {
    session.isActive = true;

    render(<App history={createMemoryHistory({ initialEntries: ["/login"] })} />);

    expect(await dashboard()).toBeInTheDocument();
  });

  test("is shown when the API cannot be reached", async () => {
    server.use(http.post("*/api/admin/auth/refresh", () => HttpResponse.error()));

    const { button } = await openLogin();

    expect(button).toBeEnabled();
  });

  test("stays and gives a reason that says nothing about the account", async () => {
    const form = await openLogin();

    await userEvent.type(form.email, email);
    await userEvent.type(form.password, "a wrong password");
    await userEvent.click(form.button);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "メールアドレスまたはパスワードが違います。",
    );
    expect(form.button).toBeEnabled();
    expect(form.password).toHaveValue("a wrong password");
    expect(form.password).toHaveFocus();

    await userEvent.clear(form.email);
    await userEvent.click(form.button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "メールアドレスを入力してください。",
    );
  });

  test("sends only once, however often the button is pressed", async () => {
    server.use(
      http.post("*/api/admin/auth/login", async ({ request }) => {
        signIns.push(await request.json());
        await delay(50);
        return failure(401, "sign_in_failed");
      }),
    );
    const form = await openLogin();
    await userEvent.type(form.email, email);
    await userEvent.type(form.password, password);

    await userEvent.tripleClick(form.button);
    expect(form.button).toBeDisabled();
    expect(form.button).toHaveTextContent("ログインしています…");
    await userEvent.click(form.button);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(signIns).toHaveLength(1);
  });
});

describe("a mistake in the form", () => {
  test.each([
    ["メールアドレス", "{Tab}secret", "メールアドレスを入力してください。"],
    ["メールアドレス", "admin{Tab}secret", "メールアドレスの形式で入力してください。"],
    [
      "メールアドレス",
      `${"a".repeat(243)}@example.com{Tab}secret`,
      "メールアドレスは 254 文字以内で入力してください。",
    ],
    ["パスワード", `${email}{Tab}`, "パスワードを入力してください。"],
  ])("in the field %s is shown there, and nothing is sent", async (label, keys, reason) => {
    const form = await openLogin();

    await userEvent.type(form.email, keys);
    await userEvent.click(form.button);

    const field = screen.getByLabelText(label);
    expect(await screen.findByRole("alert")).toHaveTextContent(reason);
    expect(field).toHaveAccessibleDescription(reason);
    expect(field).toHaveFocus();
    expect(signIns).toEqual([]);
  });
});

test.each([
  ["too many attempts", () => failure(429, "too_many_attempts"), /15 分ほど待って/],
  ["a problem of the server", () => failure(500, "unexpected"), /サーバーで問題が起きました/],
  ["no connection", () => HttpResponse.error(), /サーバーに接続できませんでした/],
])("the login tells apart %s", async (_, answer, reason) => {
  server.use(http.post("*/api/admin/auth/login", answer));
  const form = await openLogin();

  await userEvent.type(form.email, email);
  await userEvent.type(form.password, password);
  await userEvent.click(form.button);

  // One message in the form, and no notification that repeats it.
  expect(await screen.findAllByText(reason)).toHaveLength(1);
});
