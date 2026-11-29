import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Icon } from '../icons';
import { useDrawerRouter } from './drawerTrail';
import { monthInStack, steppedMonthSearch, type MonthIds, type StackMonth } from './monthStack';

const monthName = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

export type MonthBarProps = MonthIds & {
  /** The last month there is to step to. Default the current month. */
  latest?: StackMonth;
};

/**
 * The detail drawer's month: Previous Month, the month and Next Month in one bar above every surface, while a month is
 * anywhere in the drawer's stack. It keeps its place as the person opens an issue or a record from the month. Stepping
 * moves every month in the stack together and returns to the deepest one, so what shows always matches the bar. It
 * reads and writes the stack through `DrawerRouterContext`; pass it to `useDetailSlot` as `header`.
 *
 * @summary The month a drawer's surfaces are about, with Previous and Next, above every surface.
 * @import import { MonthBar } from 'src/components/MonthBar';
 */
export function MonthBar({ monthOf, atMonth, latest }: MonthBarProps) {
  const { search, replace } = useDrawerRouter();
  const stacked = monthInStack(search, { monthOf });
  if (!stacked) return null;
  const { year, monthIndex } = stacked.month;
  const today = new Date();
  const last = latest ?? { year: today.getFullYear(), monthIndex: today.getMonth() };
  const atLast = year * 12 + monthIndex >= last.year * 12 + last.monthIndex;
  const step = (by: number) => () => {
    const next = steppedMonthSearch(search, by, { monthOf, atMonth });
    if (next) replace(next);
  };
  return (
    <>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, px: 2, py: 1 }}>
        <Tooltip title="Previous Month">
          <IconButton aria-label="Previous Month" onClick={step(-1)}>
            <Icon name="chevron_left" />
          </IconButton>
        </Tooltip>
        <Typography variant="subtitle1" component="p" aria-live="polite" sx={{ minWidth: 0, textAlign: 'center', flex: 1 }}>
          {monthName.format(Date.UTC(year, monthIndex, 1))}
        </Typography>
        <Tooltip title="Next Month">
          <span>
            <IconButton aria-label="Next Month" onClick={step(1)} disabled={atLast}>
              <Icon name="chevron_right" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
      <Divider />
    </>
  );
}
