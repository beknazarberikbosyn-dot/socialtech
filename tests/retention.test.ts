import { expect, it } from "vitest";
import { retention } from "../src/lib/study";

it("requires two complete passing checks in order", () => {
  const control = { at: "2026-02-01", right: 3, total: 4 };
  const delayed = { ...control, at: "2026-02-15" };
  expect(retention({})).toBe("unverified");
  expect(retention({ control })).toBe("waiting");
  expect(retention({ control: delayed, delayed: control })).toBe("waiting");
  expect(retention({ control, delayed: { ...delayed, right: 2 } })).toBe("practice");
  expect(retention({ control, delayed })).toBe("retained");
});
