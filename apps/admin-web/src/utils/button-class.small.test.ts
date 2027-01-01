import { expect, test } from "vitest";
import { buttonClass } from "./button-class";

test("a button looks primary unless something else is asked for", () => {
  expect(buttonClass()).toBe(buttonClass("primary"));
  expect(buttonClass()).not.toBe(buttonClass("secondary"));
});
