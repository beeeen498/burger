import { expect, test } from "vitest";
import { toCents } from "./money";

test("toCents removes the tiny errors of decimal maths", () => {
  expect(8.99 - 0.899).not.toBe(8.091); // the problem it solves
  expect(toCents(8.99 - 0.899)).toBe(8.09);
  expect(toCents(0.1 + 0.2)).toBe(0.3);
});

test("toCents rounds half a cent up", () => {
  expect(toCents(1.005)).toBe(1.01);
  expect(toCents(2.345)).toBe(2.35);
});

test("toCents keeps whole amounts as they are", () => {
  expect(toCents(14.99)).toBe(14.99);
  expect(toCents(0)).toBe(0);
});
