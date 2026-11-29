import { useMemo, useState } from 'react';
import Paper from '@mui/material/Paper';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { DrawerRouterContext } from 'src/components/drawerTrail';
import { MonthBar } from 'src/components/MonthBar';

/**
 * Kilowatt's `MonthBar`: the month the detail drawer is about, above every surface. Each story holds the drawer's
 * stack in a search string, as the app's router does.
 */
const meta = {
  title: 'Navigation/MonthBar',
  component: MonthBar,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['IconButton', 'Divider', 'Tooltip', 'Typography'] },
  args: {
    monthOf: (id) => {
      const match = /^month-(\d{4})-(\d{2})$/.exec(id);
      return match ? { year: Number(match[1]), monthIndex: Number(match[2]) - 1 } : undefined;
    },
    atMonth: (_, { year, monthIndex }) => `month-${year}-${String(monthIndex + 1).padStart(2, '0')}`,
    latest: { year: 2026, monthIndex: 8 },
  },
  render: function Render(args) {
    // Stands in for the app's router.
    const [search, setSearch] = useState('?item=issue-1&under=month-2026-08');
    const router = useMemo(() => ({ search, replace: setSearch }), [search]);
    return (
      <DrawerRouterContext value={router}>
        <Paper elevation={2} sx={{ maxWidth: 440 }}>
          <MonthBar {...args} />
        </Paper>
      </DrawerRouterContext>
    );
  },
} satisfies Meta<typeof MonthBar>;

export default meta;
type Story = StoryObj<typeof meta>;

const name = (year: number, monthIndex: number) => new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(year, monthIndex, 1));

/** The month in the stack, under the issue opened from it. Stepping moves the month and returns to it. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText(name(2026, 7))).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Previous Month' }));
    await expect(canvas.getByText(name(2026, 6))).toBeVisible();
  },
};

/** At the last month there is, Next Month is disabled. */
export const LatestMonth: Story = {
  name: 'Latest month',
  args: { latest: { year: 2026, monthIndex: 7 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Next Month' })).toBeDisabled();
  },
};
