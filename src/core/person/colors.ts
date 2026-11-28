export const SIGNATURE = "#ff6a1a";

/** Saturated body colors, in the order of the reference picker. */
export const PALETTE = [
  { value: "#f4f4f4", name: "White" },
  { value: "#a8693f", name: "Brown" },
  { value: "#f2384b", name: "Red" },
  { value: SIGNATURE, name: "Orange" },
  { value: "#f8a01c", name: "Amber" },
  { value: "#1fbf68", name: "Green" },
  { value: "#14b3a5", name: "Teal" },
  { value: "#1f7cf2", name: "Blue" },
  { value: "#8b5cf6", name: "Purple" },
  { value: "#ec4899", name: "Pink" },
  { value: "#7a7a7a", name: "Gray" },
];

export const SKINS = ['#fbe2d0', '#f6d5bd', '#f0c19c', '#e3a47c', '#c98a5e', '#a8714c', '#8a553a', '#6e412b', '#4f2f20'];
export const HAIR_COLORS = ['#1c1a1f', '#3a2418', '#6b4428', '#a8562c', '#e0611c', '#c98a3a', '#e3c072', '#ecebe6', '#9a9590', '#ff8a9a', '#6f9bef', '#8a5cd6'];
export const CLOTH = [...PALETTE.map((s) => s.value), '#f7f2e7', '#1f1f26'];
