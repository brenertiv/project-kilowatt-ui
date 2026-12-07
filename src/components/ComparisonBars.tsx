import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { Theme } from '@mui/material/styles';
import { TruncatedText } from './TruncatedText';

/** One figure in a `ComparisonBars`: a period and its value. */
export type ComparisonRow = {
  /** What the figure is: the period's name, `Jan–Jun 2026`. */
  label: string;
  /** The figure, in the chart's `unit`. Leave it out where there is no data: the row draws an outline and says No data. */
  value?: number;
  /** The baseline row, drawn in `chart.neutral`. Default `false`: the first series color. */
  neutral?: boolean;
  /** Identifies the row where two can share a label. Default: the label. */
  key?: string;
  /** A fact under the bar: `Bills`. Default none. */
  note?: string;
  /** Makes the whole row a button that opens what it names. Default none. */
  onOpen?: () => void;
  /** What the row opens, as its tooltip and in its name; it starts with a verb: `View March details for Harbor Point`. Default `View {label} details`. */
  openLabel?: string;
  /** With the chart's `onRowClick`, whether this row is the one chosen (a filter it sets), as its button's `aria-pressed`. Default `false`. */
  pressed?: boolean;
};

export type ComparisonBarsProps = {
  /** The figures, in reading order: the period that is the point first, then its baseline. */
  rows: ComparisonRow[];
  /** The unit, written after each value: `kWh`. */
  unit: string;
  /** What the comparison is, for screen readers: the list's accessible name. */
  label: string;
  /** Ranks the rows: largest first, the ones with no figure last, each value followed by its share of the total. Default `false`, the order given and no share. */
  ranked?: boolean;
  /** How many rows show before Show All. Default all of them, or 10 when `ranked`. */
  limit?: number;
  /** What a row with no figure says in its place. Default `No data`. */
  empty?: string;
  /** Makes each row without its own `onOpen` a toggle button that hands its row back, so the page can narrow to it (a filter); the row's `pressed` says which is chosen. Default none: the rows are plain. */
  onRowClick?: (row: ComparisonRow) => void;
};

const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 });
const whole = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

/** A whole row as a button, with room around it for the hover tint without moving its text. */
const rowButtonSx = {
  display: 'block',
  width: (theme: Theme) => `calc(100% + ${theme.spacing(2)})`,
  mx: -1,
  px: 1,
  py: 0.75,
  my: -0.75,
  borderRadius: 1,
  '&:hover': { bgcolor: 'action.hover' },
  '&[aria-pressed="true"]': { bgcolor: 'action.selected' },
} as const;

/** A row's color, read through `theme.vars` so the bars follow the active color scheme. */
function barColor(theme: Theme, neutral?: boolean): string {
  const { chart } = (theme.vars ?? theme).palette;
  return neutral ? chart.neutral : chart.series[0];
}

/**
 * Figures side by side as bars: this period against the same months a year earlier, or a total's items ranked largest
 * first (`ranked`). The period that is the point takes the first series color and its baseline `chart.neutral`
 * (Rules → Charts, Highlight, don't rainbow); ranked rows share the first series color; a row with no figure is an
 * outline. Each row is named and writes its value in full, so nothing rests on the bar alone. A row with `onOpen` is a
 * button for the whole row; with `onRowClick`, every other row is a toggle button that sets a filter. Built from MUI's `Box`, `ButtonBase` and `Typography`, as `SegmentedBar` is: a bar and its
 * label need no canvas, so every row takes the keyboard.
 *
 * @summary Figures as labelled bars: one against a neutral baseline, or a total's items ranked and openable.
 * @import import { ComparisonBars } from 'src/components/ComparisonBars';
 */
export function ComparisonBars({
  rows,
  unit,
  label,
  ranked = false,
  limit = ranked ? 10 : Infinity,
  empty = 'No data',
  onRowClick,
}: ComparisonBarsProps) {
  const [all, setAll] = useState(false);
  const ordered = ranked ? [...rows].sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.label.localeCompare(b.label)) : rows;
  const top = Math.max(0, ...rows.map((row) => row.value ?? 0));
  const total = rows.reduce((sum, row) => sum + (row.value ?? 0), 0);
  const shown = all ? ordered : ordered.slice(0, limit);
  return (
    <Stack sx={{ gap: 1 }}>
      <Stack component="ul" aria-label={label} sx={{ listStyle: 'none', m: 0, p: 0, gap: 1.5 }}>
        {shown.map((row) => {
          const none = row.value === undefined;
          const width = none || top === 0 ? 0 : Math.max(2, (row.value! / top) * 100);
          const figure = none ? empty : `${whole.format(row.value!)} ${unit}${ranked && total > 0 ? ` · ${percent.format(row.value! / total)}` : ''}`;
          const openLabel = row.openLabel ?? `View ${row.label} details`;
          const body = (
            <Stack sx={{ gap: 0.5, width: '100%', textAlign: 'start' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                {/* A long label truncates with its full text in a tooltip (Rules → Content and layout); an openable row's
                    tooltip and name carry it, since a button can't hold another tab stop. */}
                <Typography variant="caption" color={row.onOpen ? 'primary' : 'textSecondary'} component="div" noWrap={Boolean(row.onOpen)} sx={{ minWidth: 0 }}>
                  {row.onOpen ? row.label : <TruncatedText>{row.label}</TruncatedText>}
                </Typography>
                <Typography variant="caption" sx={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                  {figure}
                </Typography>
              </Stack>
              {/* The track is the card's surface edge; the bar fills its share of the largest figure. */}
              <Box
                aria-hidden
                sx={(theme) => ({
                  height: 8,
                  // Chart marks have square corners (Rules → Charts).
                  borderRadius: 0,
                  border: 1,
                  borderColor: none ? barColor(theme, row.neutral) : 'transparent',
                  bgcolor: none ? 'transparent' : 'background.level2',
                  overflow: 'hidden',
                })}
              >
                {!none && <Box sx={(theme) => ({ height: '100%', width: `${width}%`, bgcolor: barColor(theme, row.neutral) })} />}
              </Box>
              {row.note && (
                <Typography variant="caption" color="textSecondary">
                  {row.note}
                </Typography>
              )}
            </Stack>
          );
          return (
            <li key={row.key ?? row.label}>
              {row.onOpen ? (
                <Tooltip title={openLabel} placement="left">
                  <ButtonBase
                    onClick={row.onOpen}
                    aria-label={`${row.label}: ${figure}${row.note ? `, ${row.note}` : ''}. ${openLabel}`}
                    sx={rowButtonSx}
                  >
                    {body}
                  </ButtonBase>
                </Tooltip>
              ) : onRowClick ? (
                <ButtonBase
                  onClick={() => onRowClick(row)}
                  aria-pressed={row.pressed ?? false}
                  aria-label={`${row.label}: ${figure}${row.note ? `, ${row.note}` : ''}`}
                  sx={rowButtonSx}
                >
                  {body}
                </ButtonBase>
              ) : (
                body
              )}
            </li>
          );
        })}
      </Stack>
      {ordered.length > limit && (
        <Box>
          <Button aria-expanded={all} onClick={() => setAll((open) => !open)}>
            {all ? 'Show Fewer' : `Show All ${whole.format(ordered.length)}`}
          </Button>
        </Box>
      )}
    </Stack>
  );
}
