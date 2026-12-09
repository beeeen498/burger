// Which cart items can't be ordered right now (sold out, or outside their opening hours)?
// The cart is kept in the browser, so it can be hours old: checkout asks the database again
// and uses this to decide. Plain logic, no database access here.

import { hoursLabel, isOpenAt, type OpeningHours } from "./menuHours";

// -- The fields of a menu item the check needs --
export interface MenuAvailability extends OpeningHours {
  id: string;
  is_sold_out: boolean;
}

export type Unavailable =
  | { cartId: string; reason: "sold_out" }
  | { cartId: string; reason: "removed" } // deleted from the menu after it went into the bag
  | { cartId: string; reason: "closed"; hours: string };

// -- Columns checkout asks for (tests recognise the request by this exact value) --
export const AVAILABILITY_COLUMNS = "id,is_sold_out,available_from,available_until";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// -- Cart id → menu item id. Burger of the Day is "botd-<id>"; custom and secret burgers
// aren't menu items, so they get null (nothing to check) --
export function menuItemId(cartId: string): string | null {
  const id = cartId.startsWith("botd-") ? cartId.slice("botd-".length) : cartId;
  return UUID.test(id) ? id : null;
}

export function findUnavailable(
  cartIds: string[],
  menu: MenuAvailability[],
  now: Date,
): Unavailable[] {
  const byId = new Map(menu.map((item) => [item.id, item]));
  const result: Unavailable[] = [];
  for (const cartId of cartIds) {
    const id = menuItemId(cartId);
    if (!id) continue;
    const item = byId.get(id);
    if (!item) result.push({ cartId, reason: "removed" });
    else if (item.is_sold_out) result.push({ cartId, reason: "sold_out" });
    else if (!isOpenAt(item, now)) result.push({ cartId, reason: "closed", hours: hoursLabel(item) });
  }
  return result;
}
