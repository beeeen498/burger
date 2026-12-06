// ----- Menu categories: one list for the menu page and the admin (review item #18) -----
// The admin used to offer categories the menu never shows, so new items disappeared.

// -- In menu order --
export const MENU_CATEGORIES = [
  "single",
  "meal",
  "breakfast",
  "extras",
  "sauces",
  "desserts",
] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  single: "Singles",
  meal: "Meal Items",
  breakfast: "Breakfast",
  extras: "Extras",
  sauces: "Sauces",
  desserts: "Desserts",
};

// -- Burgers: they have a bun and ingredients, and their own detail page --
export const BURGER_CATEGORIES: readonly string[] = ["single", "meal"];
