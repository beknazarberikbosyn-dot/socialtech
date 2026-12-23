import { it, expect } from "vitest";
import { mistake } from "../src/lib/mistake";
it("only suggests a matched misconception",()=>{
  expect(mistake("2(x − 3) = x","3",6)?.en).toContain("distribution");
  expect(mistake("1/3 + 1/4","2/7",7/12)?.en).toContain("denominators");
  expect(mistake("1/3 + 1/4","7/12",7/12)).toBeUndefined();
  expect(mistake("1/3 + 1/4","",7/12)).toBeUndefined();
});
