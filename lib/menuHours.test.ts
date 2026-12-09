import { describe, expect, test } from "vitest";
import { hoursLabel, isOpenAt } from "./menuHours";

const BREAKFAST = { available_from: "07:00:00", available_until: "11:00:00" };
const at = (time: string) => new Date(`2026-12-02T${time}:00`);

describe("isOpenAt", () => {
  test("open from the start time, closed from the end time", () => {
    expect(isOpenAt(BREAKFAST, at("06:59"))).toBe(false);
    expect(isOpenAt(BREAKFAST, at("07:00"))).toBe(true);
    expect(isOpenAt(BREAKFAST, at("10:59"))).toBe(true);
    expect(isOpenAt(BREAKFAST, at("11:00"))).toBe(false);
  });

  test("items without hours are always open", () => {
    expect(isOpenAt({ available_from: null, available_until: null }, at("03:00"))).toBe(true);
  });

  test("unreadable hours count as open (a typo must not hide food)", () => {
    expect(isOpenAt({ available_from: "7am", available_until: "11:00" }, at("15:00"))).toBe(true);
    expect(isOpenAt({ available_from: "25:00", available_until: "11:00" }, at("15:00"))).toBe(true);
    expect(isOpenAt({ available_from: "22:00", available_until: "02:00" }, at("15:00"))).toBe(true);
  });
});

test("hoursLabel shows hours without seconds", () => {
  expect(hoursLabel(BREAKFAST)).toBe("07:00–11:00");
});
