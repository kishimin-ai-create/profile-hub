import { describe, expect, test } from "bun:test";

import { clientAddressOf } from "./client-address";

describe("clientAddressOf", () => {
  test.each([
    ["203.0.113.7", "203.0.113.7"],
    ["::ffff:203.0.113.7", "203.0.113.7"],
    ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2::"],
    ["2001:db8:1:2:ffff::", "2001:db8:1:2::"],
    [undefined, "unknown"],
    ["nonsense", "unknown"],
  ])("counts %p as %p", (header, address) => {
    expect(clientAddressOf(header)).toBe(address);
  });
});
