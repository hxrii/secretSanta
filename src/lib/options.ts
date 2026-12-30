/** The choices members can pick from. `hue` is the colour it lends to the app's theme. */
export type Option = { id: string; label: string; hue: string };

export const INTERESTS: Option[] = [
  { id: "electronics", label: "Electronics", hue: "#2f8cff" },
  { id: "gaming", label: "Gaming", hue: "#8b3dff" },
  { id: "books", label: "Books", hue: "#c9772b" },
  { id: "music", label: "Music", hue: "#ff3d9a" },
  { id: "movies", label: "Movies & TV", hue: "#e0263c" },
  { id: "sports", label: "Sports", hue: "#ff7a1a" },
  { id: "fitness", label: "Fitness", hue: "#a4d61f" },
  { id: "cooking", label: "Cooking", hue: "#ff5a36" },
  { id: "coffee", label: "Coffee & tea", hue: "#96592f" },
  { id: "sweets", label: "Sweets & snacks", hue: "#ff86b8" },
  { id: "art", label: "Art & craft", hue: "#ffc021" },
  { id: "fashion", label: "Fashion", hue: "#d13ce0" },
  { id: "selfcare", label: "Self-care", hue: "#f5a3c7" },
  { id: "home", label: "Home & decor", hue: "#e0a066" },
  { id: "plants", label: "Plants & garden", hue: "#2fbf5b" },
  { id: "travel", label: "Travel", hue: "#18c5d9" },
  { id: "pets", label: "Pets", hue: "#f0a13a" },
  { id: "boardgames", label: "Board games", hue: "#13a68a" },
];

export const COLOURS: Option[] = [
  { id: "red", label: "Red", hue: "#e02b3c" },
  { id: "orange", label: "Orange", hue: "#ff8126" },
  { id: "yellow", label: "Yellow", hue: "#ffdb3a" },
  { id: "gold", label: "Gold", hue: "#d9a62e" },
  { id: "green", label: "Green", hue: "#249b4f" },
  { id: "mint", label: "Mint", hue: "#8fe8c0" },
  { id: "teal", label: "Teal", hue: "#129a9a" },
  { id: "sky", label: "Sky blue", hue: "#74c8ff" },
  { id: "blue", label: "Blue", hue: "#2556e0" },
  { id: "purple", label: "Purple", hue: "#7a35d6" },
  { id: "pink", label: "Pink", hue: "#ff7ab6" },
  { id: "brown", label: "Brown", hue: "#7d4a2a" },
  { id: "black", label: "Black", hue: "#16161c" },
  { id: "grey", label: "Grey", hue: "#8d97a3" },
  { id: "white", label: "White", hue: "#ffffff" },
];

/** The colours for a set of picks, interests first. */
export function huesFor(interests: string[], colours: string[]): Option[] {
  return [
    ...INTERESTS.filter((o) => interests.includes(o.id)),
    ...COLOURS.filter((o) => colours.includes(o.id)),
  ];
}
