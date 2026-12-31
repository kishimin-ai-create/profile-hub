import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, test } from "vitest";
import { codeOf, invalidFieldsOf, isUnauthenticated, messageOf } from "./api-error";

const answered = (data: unknown) =>
  new AxiosError("", "", undefined, undefined, { data } as AxiosResponse);
const failure = (code: string, fields: string[] = []) =>
  answered({
    error: { code, message: "", fields: fields.map((field) => ({ field, reason: "" })) },
  });

describe("an error of the API", () => {
  test("names its kind and the refused fields", () => {
    const error = failure("invalid_input", ["name", "technologies.0"]);

    expect(codeOf(error)).toBe("invalid_input");
    expect(invalidFieldsOf(error)).toEqual(["name", "technologies.0"]);
  });

  test("tells an ended session from a failed sign-in", () => {
    expect(
      ["unauthenticated", "sign_in_failed"].map((code) => isUnauthenticated(failure(code))),
    ).toEqual([true, false]);
  });
});

test.each([
  ["no connection", new AxiosError()],
  ["an answer without content", answered(undefined)],
  ["an answer of something else", answered("<html></html>")],
  ["a mistake of the console", new TypeError()],
])("%s has neither kind nor fields", (_, error) => {
  expect(codeOf(error)).toBeUndefined();
  expect(invalidFieldsOf(error)).toEqual([]);
});

test("the message tells a missing connection from a problem of the server", () => {
  expect(messageOf(new AxiosError())).toMatch(/接続できません/);
  expect(messageOf(failure("unexpected"))).toMatch(/サーバーで問題/);
  expect(messageOf(new TypeError())).toMatch(/サーバーで問題/);
});
