/** 字體大小 (user request 2027-01-01): "default" = the switch in 設定 is off. Scales are in index.css. */
export type FontSize = "default" | "small" | "medium" | "large";

export const FONT_SIZES: { value: FontSize; label: string }[] = [
  { value: "small", label: "小" },
  { value: "medium", label: "中" },
  { value: "large", label: "大" },
];

export function applyFontSize(size: FontSize): void {
  const root = document.documentElement;
  if (FONT_SIZES.some((f) => f.value === size)) root.dataset.fontSize = size;
  else delete root.dataset.fontSize;
}
