import { useEffect, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { usePageScroll } from './pageScroll';

/** How far under the page's foot the next cards are drawn, in pixels, so they are there before the reader arrives. */
const ahead = 600;
const number = new Intl.NumberFormat();

/**
 * A card list that scrolls on, as a page's only grid scrolls its rows (Rules → Content and layout): the first `batch`
 * cards, then `batch` more each time the page comes within 600px of the end of them. The cards sit in the page and the
 * page scrolls them; none is taken away once drawn. An `IntersectionObserver` on a mark under the cards, read against
 * what scrolls the page (`usePageScroll`), draws the next ones. A new search or filter (`resetKey`) starts again.
 *
 * Draw `shown` in the card grid, place `sentinel` straight after it and `total` under that.
 *
 * @summary The cards drawn so far, the mark that draws more as the page scrolls, and the total line.
 * @import import { useInfiniteCards } from 'src/components/useInfiniteCards';
 * @param items Every card's item, in the order shown.
 * @param resetKey The list's search and filters as one value; a change starts again from the first batch.
 * @param batch How many are drawn at a time. Default 24, which fills rows of two, three and four.
 */
export function useInfiniteCards<T>(items: T[], resetKey: string | number, batch = 24) {
  const { root } = usePageScroll();
  const [drawn, setDrawn] = useState({ key: resetKey, count: batch });
  const count = drawn.key === resetKey ? drawn.count : batch;
  const [mark, setMark] = useState<HTMLElement | null>(null);
  const more = items.length > count;
  useEffect(() => {
    if (!mark || !more) return;
    // Observed again after each batch, so a mark still in reach draws the next one until the page is full.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setDrawn({ key: resetKey, count: count + batch });
      },
      { root, rootMargin: `0px 0px ${ahead}px 0px` },
    );
    observer.observe(mark);
    return () => observer.disconnect();
  }, [mark, more, root, resetKey, count, batch]);
  const sentinel: ReactNode = more ? <Box ref={setMark} aria-hidden /> : null;
  const total: ReactNode = (
    <Typography variant="body2" color="textSecondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {`Total: ${number.format(items.length)}`}
    </Typography>
  );
  return {
    /** The items whose cards are drawn so far. */
    shown: items.slice(0, count),
    /** The mark under the cards that draws the next batch; nothing once every card is drawn. */
    sentinel,
    /** The line under the cards: "Total: 208". */
    total,
  };
}
