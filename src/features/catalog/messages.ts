export const categoryLabels = {
  keychain: "Keychains",
  earring: "Earrings",
  talavera: "Talavera",
} as const;

export const productLabels = {
  certified_talavera: "Certified Talavera",
  talavera_inspired: "Talavera inspired",
  hand_painted_ceramic: "Hand painted ceramic",
} as const;

export const shop = {
  title: "Shop",
  search: "Search",
  category: "Category",
  artisan: "Artisan",
  sort: "Sort by",
  all: "All",
  apply: "Apply filters",
  refine: "Search and sort",
  sorts: { newest: "Newest", price_asc: "Price: low to high", price_desc: "Price: high to low" },
  emptyTitle: "Nothing matches yet",
  emptyMessage: "Try another word or remove a filter.",
  clear: "Clear filters",
  soldOut: "Sold out",
  by: (name: string) => `by ${name}`,
  left: (count: number) => (count === 1 ? "Last one" : `${count} available`),
};

export const product = {
  madeBy: "Made by",
  vary: "Handmade pieces vary. Colour and pattern will differ slightly from the photo.",
  vatIncluded: "VAT included. Shipping is shown in the cart.",
  size: "Size",
  materials: "Materials",
  care: "Care",
  label: "Type",
  glaze: "Glaze and lead",
  foodSafety: "Food safety",
  notForFood: "Decorative piece. Do not use it for food or drink.",
  safety: "Safety information",
  manufacturer: "Manufacturer",
  euResponsible: "EU responsible business",
  details: "Details",
  about: "About the piece",
  safetyGroup: "Glaze and safety",
  businessGroup: "Who is responsible",
  assurances: [
    "Ships within the European Union",
    "14 days after delivery to return it",
    "Card payment handled by Stripe",
  ],
};
