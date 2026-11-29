/**
 * The filters bar's priority fold: how many of a page's
 * filters, taken in their priority order, sit on the bar's row in the width left beside the pinned parts. The rest
 * fold into the Filters field, which takes its own width only while something is folded. A filter never jumps ahead
 * of a more important one to fill a gap, and nothing moves when a filter is set.
 */
export function fitFilters({ widths, available, fieldWidth, gap }: { widths: readonly number[]; available: number; fieldWidth: number; gap: number }) {
  let used = 0;
  for (let index = 0; index < widths.length; index += 1) {
    const next = used + widths[index] + gap;
    const rest = index + 1 < widths.length;
    if (next + (rest ? fieldWidth + gap : 0) > available) return index;
    used = next;
  }
  return widths.length;
}
