import { expect, test } from "vitest";
import page from "../../index.html?raw";
import robots from "../../public/robots.txt?raw";

test("search engines are told to leave the console out", () => {
  const { head } = new DOMParser().parseFromString(page, "text/html");

  expect(head.querySelector("meta[name=robots]")?.getAttribute("content")).toBe(
    "noindex, nofollow",
  );
  expect(robots).toBe("User-agent: *\nDisallow: /\n");
});
