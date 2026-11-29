import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Fade from '@mui/material/Fade';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { usePageScroll, usePinned } from './pageScroll';
import { TruncatedText } from './TruncatedText';
import { PeriodPicker, type PeriodPickerProps } from './PeriodPicker';

/** The property a page at property scope is about, as its condensed line shows it. */
export type PageHeaderProperty = {
  /** The property's name. */
  name: string;
};

export type PageHeaderProps = {
  /** The page's title, as an `h1`, and the condensed line once the header has scrolled away. */
  title: string;
  /** The title's type style: `'h3'` for a page, `'h1'` for a report, at `h2`'s size below `sm`. The condensed line is the same either way. Default `'h3'`. */
  titleVariant?: 'h3' | 'h1';
  /** The page's own controls: at the header's right, and at the condensed line's right once it's pinned. Default none. */
  actions?: ReactNode;
  /** The page's period, at the header's right and at the condensed line's right once it's pinned: `PeriodPicker`'s props, which the header sizes and sets `prominent` itself. Default none. */
  period?: Omit<PeriodPickerProps, 'fullWidth' | 'size' | 'anchor' | 'prominent'>;
  /** The page's tabs (`TabStrip`), over the filters, which pin under the condensed line. Default none. */
  tabs?: ReactNode;
  /** The page's filters row (`FilterBar`), which pins under the condensed line and the tabs. Default none. */
  filters?: ReactNode;
  /** A report's description, under the title, in `body1` and `text.secondary`. Default none. */
  description?: ReactNode;
  /** At property scope, the property the page is about, in the condensed line: its name after the title, in `text.tertiary`. The title itself stands alone, since the header's scope button already names the property. Default none. */
  property?: PageHeaderProperty;
  /** A report's or dashboard's byline (its author, date and scope as a chip or a line), under the header; it scrolls away with it. Default none. */
  byline?: ReactNode;
  /** A node on the title's line, after the title, such as the page's AI summary chip; it scrolls away with the title. Default none. */
  summary?: ReactNode;
};

/** The condensed line's height, in theme spacing units; the band overlaps the header's foot by it. Room for the period's field and its label. */
const line = 7;

/**
 * A page's title and, at its right, its controls and its period. As the page scrolls the title scrolls away and a
 * one-line condensed title pins at the top of the page, with the same controls and period at its right and the page's
 * tabs and filters under it, so all three stay in reach. They share one sticky band that overlaps the
 * header's foot by the line's height, so the line has room without moving anything, and it shows only once the band is
 * pinned. A `summary` sits on the title's line, a `description` under it, and a `byline` under the header; all of them
 * scroll away with it. Use it inside `AppShell`, which says what scrolls the page.
 *
 * @summary A page's title and period, that shrink to one pinned line with the page's tabs and filters under it, as the page scrolls.
 * @import import { PageHeader } from 'src/components/PageHeader';
 */
export function PageHeader({ title, titleVariant = 'h3', actions, period, tabs, filters, description, property, byline, summary }: PageHeaderProps) {
  const theme = useTheme();
  const { top, inset } = usePageScroll();
  const [sentinel, setSentinel] = useState<HTMLElement | null>(null);
  const [lineElement, setLineElement] = useState<HTMLElement | null>(null);
  const pinned = usePinned(sentinel, lineElement);
  // A report's title: the theme's `h1`, at `h2`'s size on a phone.
  const titleSize = titleVariant === 'h1' ? { fontSize: { xs: theme.typography.h2.fontSize, sm: theme.typography.h1.fontSize } } : {};

  return (
    <>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        // Centered on the period and the actions, except where a description makes the title's side taller.
        sx={{ gap: 2, alignItems: { sm: description ? 'flex-start' : 'center' }, justifyContent: 'space-between', mb: 3 }}
      >
        <Box sx={{ minWidth: 0, maxWidth: '65ch' }}>
          {summary ? (
            // The summary sits on the title's line, centred on it, and widens into the space after it.
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center', mb: description ? 1 : 0 }}>
              <Typography variant={titleVariant} component="h1" sx={{ minWidth: 0, ...titleSize }}>
                {title}
              </Typography>
              {summary}
            </Stack>
          ) : (
            <Typography variant={titleVariant} component="h1" gutterBottom={Boolean(description)} sx={titleSize}>
              {title}
            </Typography>
          )}
          {description && (
            <Typography variant="body1" color="textSecondary" component="div">
              {description}
            </Typography>
          )}
        </Box>
        {(actions || period) && (
          <Stack direction="row" sx={{ gap: 1, flexShrink: 0, flexWrap: 'wrap', alignItems: 'center' }}>
            {actions}
            {period && (
              <Box sx={{ width: (t) => ({ xs: '100%', sm: t.spacing(32) }) }}>
                <PeriodPicker {...period} prominent anchor="right" fullWidth />
              </Box>
            )}
          </Stack>
        )}
      </Stack>
      {byline && <Box sx={{ mt: -1.5, mb: 3 }}>{byline}</Box>}
      <Box ref={setSentinel} />
      <Box
        sx={{
          position: 'sticky',
          // Until it's pinned the band sits a line higher, so the line stays above the edge, where nothing shows.
          top: pinned ? top : `calc(${top} - ${theme.spacing(line)})`,
          zIndex: 'appBar',
          mt: -line,
          mx: -inset,
          px: inset,
          // The band covers the header's foot only once it's pinned; until then clicks reach the header under it.
          pointerEvents: pinned ? 'auto' : 'none',
          bgcolor: pinned ? 'background.level2' : 'transparent',
          borderBottom: pinned ? 1 : 0,
          borderColor: 'divider',
        }}
      >
        {/* It goes at once, so it never draws over the title and period it stood in for. */}
        <Fade in={pinned} timeout={{ enter: theme.transitions.duration.enteringScreen, exit: 0 }}>
          <Stack ref={setLineElement} direction="row" sx={{ height: (t) => t.spacing(line), gap: 1, alignItems: 'center' }}>
            <Typography variant="h6" component="p" sx={{ flex: 1, minWidth: 0, display: 'flex', gap: 1 }}>
              {/* The property's name gives way before the page's title. */}
              <Box component="span" sx={{ minWidth: 0, flexShrink: property ? 0 : 1, maxWidth: '100%' }}>
                <TruncatedText>{title}</TruncatedText>
              </Box>
              {property && (
                <Box component="span" sx={{ minWidth: 0, color: 'text.tertiary' }}>
                  <TruncatedText>{property.name}</TruncatedText>
                </Box>
              )}
            </Typography>
            {actions && <Stack direction="row" sx={{ gap: 1, flexShrink: 0 }}>{actions}</Stack>}
            {period && (
              <Box sx={{ flexShrink: 0, width: (t) => ({ xs: t.spacing(28), sm: t.spacing(32) }) }}>
                <PeriodPicker {...period} prominent anchor="right" fullWidth />
              </Box>
            )}
          </Stack>
        </Fade>
        {/* The tabs stand on a divider across the page, which their line sits on; the filters, or the page, follow. */}
        {tabs && <Box sx={{ pointerEvents: 'auto', mx: -inset, px: inset, borderBottom: 1, borderColor: 'divider', mb: filters ? 2 : 3 }}>{tabs}</Box>}
        {filters && <Box sx={{ pointerEvents: 'auto' }}>{filters}</Box>}
      </Box>
    </>
  );
}
