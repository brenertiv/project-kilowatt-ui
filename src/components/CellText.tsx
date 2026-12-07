import { useEffect, useRef, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

/** The widest a cell's text runs before it's cut: about four words of `body2`. */
export const cellTextMax = '28ch';

/**
 * The fade at a cut line's end: a mask, so it fades into whatever is under the row (its hover, its selected tint, a
 * pinned column's surface) without naming a color. Only the mask's alpha counts, so its stops are black and transparent.
 */
export const fadeOut: SxProps<Theme> = {
  maskImage: 'linear-gradient(to right, black calc(100% - 3em), transparent)',
  WebkitMaskImage: 'linear-gradient(to right, black calc(100% - 3em), transparent)',
};

const oneLine: SxProps<Theme> = { display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', minWidth: 0, maxWidth: cellTextMax };

/** Print shows a cell whole: no cut, no fade. */
const printWhole: SxProps<Theme> = { '@media print': { maxWidth: 'none', overflow: 'visible', whiteSpace: 'normal', maskImage: 'none', WebkitMaskImage: 'none' } };

export type CellTextProps = {
  /** The full text. It shows whole up to `cellTextMax` (28ch); past it, it's cut and fades out, with the full text in a tooltip. */
  children: string;
};

/**
 * A table cell's text on one line. It shows whole up to about four words (`cellTextMax`, 28ch); past that it's cut and
 * fades out over its last characters (`fadeOut`, a mask, so it fades into a hovered or selected row) rather than ending
 * on an ellipsis, and only then shows the full text in a `Tooltip` on hover and keyboard focus. It inherits the cell's
 * type. `TruncatedText` is the ellipsis version, for titles and labels.
 *
 * @summary A table cell's text on one line, cut past 28ch and faded, with the full text in a tooltip.
 * @import import { CellText } from 'src/components/CellText';
 */
export function CellText({ children }: CellTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setCut(element.scrollWidth > element.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children]);
  return (
    <Tooltip title={cut ? children : ''}>
      {/* Focusable only while cut, so keyboard users can open the tooltip too. */}
      <Typography ref={ref} component="span" variant="inherit" tabIndex={cut ? 0 : undefined} sx={[oneLine, cut && fadeOut, printWhole] as SxProps<Theme>}>
        {children}
      </Typography>
    </Tooltip>
  );
}

export type CellLineProps = {
  /** The value: a string is set as `CellText`; anything else (a link, a mark) as it is. */
  children: ReactNode;
  /** What qualifies the value, after it in `text.secondary` behind a middle dot. A string is set as `CellText`. Defaults to none. */
  detail?: ReactNode;
};

/**
 * A cell's value and what qualifies it on one line: the value, then the detail in secondary text after a middle dot,
 * each cut and faded past `cellTextMax` with its full text in its tooltip. Short of room, the detail gives way first.
 *
 * @summary A cell's value and its detail on one line, joined by a middle dot.
 * @import import { CellLine } from 'src/components/CellText';
 */
export function CellLine({ children, detail }: CellLineProps) {
  return (
    <Stack component="span" direction="row" sx={{ alignItems: 'center', gap: 0.75, minWidth: 0, whiteSpace: 'nowrap' }}>
      <Box component="span" sx={{ minWidth: 0, flexShrink: 1 }}>
        {typeof children === 'string' ? <CellText>{children}</CellText> : children}
      </Box>
      {detail != null && detail !== '' && (
        <Typography component="span" variant="inherit" color="textSecondary" sx={{ display: 'flex', gap: 0.75, minWidth: 0, overflow: 'hidden', flexShrink: 1000 }}>
          <span aria-hidden>·</span>
          {typeof detail === 'string' ? <CellText>{detail}</CellText> : detail}
        </Typography>
      )}
    </Stack>
  );
}
