import { expect, test } from "vitest";
import page from "../../index.html?raw";

test("search engines are told to leave the console out", () => {
  const { head } = new DOMParser().parseFromString(page, "text/html");

  expect(head.querySelector("meta[name=robots]")?.getAttribute("content")).toBe(
    "noindex, nofollow",
  );
});
