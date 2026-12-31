import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Loading } from "./Loading";

test("Loading is announced to assistive technology", () => {
  render(<Loading />);

  expect(screen.getByRole("status")).toHaveTextContent("読み込んでいます…");
});
