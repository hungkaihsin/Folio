import type { TextPlan } from "./fonts";
import type { Point, Rect, TextLine } from "./types";

export const textLineSpacing = 1.35;

export function replacementLayout(
  line: TextLine,
  lines: TextLine[],
  bounds: Rect,
  rows: string[],
  plan: TextPlan,
  size: number,
  fit: boolean,
  offset: Point = [0, 0],
) {
  const origin: Point = [
    line.origin[0] + offset[0],
    line.origin[1] + offset[1],
  ];
  const room = bounds[2] - origin[0] - 8;
  const available = fit ? Math.min(line.rect[2] - line.rect[0], room) : room;
  const widths = rows.map((row) => plan.width(row, 1));
  const longest = widths.reduce((width, row) => Math.max(width, row), 0);
  const effective =
    fit && longest * size > available && longest > 0
      ? available / longest
      : size;
  const width = longest * effective;
  const step = effective * textLineSpacing;
  const ascent = ((line.origin[1] - line.rect[1]) * effective) / line.size;
  const descent = ((line.rect[3] - line.origin[1]) * effective) / line.size;
  let error: string | undefined;
  if (
    (rows.length > 1 || offset.some((value) => value !== 0)) &&
    (!origin.every(Number.isFinite) ||
      origin[0] < bounds[0] - 0.1 ||
      origin[1] - ascent < bounds[1] - 0.1 ||
      origin[1] + (rows.length - 1) * step + descent > bounds[3] + 0.1)
  ) {
    error = "Keep the replacement text inside the page.";
  } else if (
    rows.slice(1).some((row, index) => {
      if (!row.trim()) return false;
      const baseline = origin[1] + (index + 1) * step;
      const right = origin[0] + widths[index + 1] * effective;
      return lines.some(
        (other) =>
          other.id !== line.id &&
          other.text.trim() &&
          other.rect[0] < right &&
          other.rect[2] > origin[0] &&
          other.rect[1] < baseline + descent - 0.25 &&
          other.rect[3] > baseline - ascent + 0.25,
      );
    })
  ) {
    error =
      "The added lines overlap existing text. Move the text to a clear area first.";
  }
  return {
    origin,
    size: effective,
    available,
    width,
    overflow: width > available + 0.1,
    error,
  };
}
