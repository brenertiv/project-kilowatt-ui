/**
 * The tab strip's fold: which of a page's tabs, by index, show in the
 * width there is. All of them where they fit; otherwise as many as fit beside the "+N" button, first tabs first, and the
 * rest go in its menu. The open tab always shows, in its own place in the order, so the strip says where you are.
 */
export function fitTabs({ widths, available, moreWidth, current }: { widths: readonly number[]; available: number; moreWidth: number; current: number }): number[] {
  const all = widths.map((_, i) => i);
  if (widths.reduce((sum, w) => sum + w, 0) <= available) return all;
  const open = widths[current] ?? 0;
  let used = open + moreWidth;
  const shown = current >= 0 && current < widths.length ? [current] : [];
  for (const i of all) {
    if (i === current) continue;
    if (used + widths[i] > available) break;
    used += widths[i];
    shown.push(i);
  }
  // Nothing to open at all would leave an empty strip, so the first tab shows whatever the width.
  return (shown.length ? shown : all.slice(0, 1)).sort((a, b) => a - b);
}
