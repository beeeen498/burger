import { describe, expect, test } from "vitest";
import { findUnavailable, menuItemId } from "./cartAvailability";

const COFFEE = { id: "11111111-1111-4111-8111-111111111111", is_sold_out: false, available_from: "07:00:00", available_until: "11:00:00" };
const FRIES = { id: "22222222-2222-4222-8222-222222222222", is_sold_out: true, available_from: null, available_until: null };
const BURGER = { id: "33333333-3333-4333-8333-333333333333", is_sold_out: false, available_from: null, available_until: null };
const MENU = [COFFEE, FRIES, BURGER];
const at = (time: string) => new Date(`2026-12-02T${time}:00`);

describe("findUnavailable", () => {
  test("closed and sold-out items are listed, with the reason", () => {
    expect(findUnavailable([COFFEE.id, FRIES.id, BURGER.id], MENU, at("15:00"))).toEqual([
      { cartId: COFFEE.id, reason: "closed", hours: "07:00–11:00" },
      { cartId: FRIES.id, reason: "sold_out" },
    ]);
  });

  test("during opening hours only sold-out items are listed", () => {
    expect(findUnavailable([COFFEE.id, FRIES.id], MENU, at("09:00"))).toEqual([
      { cartId: FRIES.id, reason: "sold_out" },
    ]);
  });

  test("Burger of the Day is checked as its menu item", () => {
    expect(findUnavailable([`botd-${COFFEE.id}`], MENU, at("15:00"))).toEqual([
      { cartId: `botd-${COFFEE.id}`, reason: "closed", hours: "07:00–11:00" },
    ]);
  });

  test("an item deleted from the menu is blocked", () => {
    expect(findUnavailable([BURGER.id], [COFFEE], at("09:00"))).toEqual([
      { cartId: BURGER.id, reason: "removed" },
    ]);
  });

  test("custom and secret burgers aren't menu items: nothing to check", () => {
    expect(menuItemId("custom-burger-1733140800000")).toBeNull();
    expect(menuItemId("secret-burger")).toBeNull();
    expect(findUnavailable(["custom-burger-1733140800000"], MENU, at("15:00"))).toEqual([]);
  });
});
