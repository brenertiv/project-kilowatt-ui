import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { useContentWidth } from 'src/components/contentWidth';
import { FilterBar, type FilterBarView } from 'src/components/FilterBar';
import { listItem, menuItem, toggleItem } from 'src/components/filterItems';
import type { Period, PeriodPreset } from 'src/components/PeriodPicker';
import { Icon } from 'src/icons';

const presets: PeriodPreset[] = [
  { id: 'ytd', label: 'Year to date', from: '2026-01', to: '2026-09' },
  { id: 'last-12', label: 'Last 12 months', from: '2025-10', to: '2026-09' },
];
const views: FilterBarView<'dashboard' | 'table'>[] = [
  { value: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
  { value: 'table', label: 'Table', icon: 'table_rows' },
];

/** Measures its box as AppShell measures `main`, so a story shows the bar at a page's width whatever the window is. */
function AtPageWidth({ width, children }: { width: number; children: ReactNode }) {
  const { measure, provide } = useContentWidth<HTMLDivElement>();
  return (
    <Box ref={measure} sx={{ width, maxWidth: '100%' }}>
      {provide(children)}
    </Box>
  );
}

type Parts = { filters?: boolean; period?: boolean; view?: boolean; fold?: boolean; search?: boolean; searchWidth?: number; actions?: boolean };

const types = [
  { value: 'office' as const, label: 'Office', count: 9 },
  { value: 'industrial' as const, label: 'Industrial', count: 5 },
  { value: 'retail' as const, label: 'Retail', count: 0 },
];
const utilities = [
  { value: 'all' as const, label: 'Energy', detail: 'kBtu' },
  { value: 'electricity' as const, label: 'Electricity', detail: 'kWh' },
  { value: 'water' as const, label: 'Water', detail: 'gal' },
];

/** A page's bar, holding its choices in state as a page would: three filters in order of importance. */
function Bar({ filters, period, view, fold, search, searchWidth, actions }: Parts) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<('office' | 'industrial' | 'retail')[]>([]);
  const [utility, setUtility] = useState<'all' | 'electricity' | 'water'>('all');
  const [estimated, setEstimated] = useState(false);
  const [chosen, setChosen] = useState<Period>('ytd');
  const [layout, setLayout] = useState<'dashboard' | 'table'>('dashboard');
  return (
    <FilterBar
      items={
        filters
          ? [
              menuItem({ id: 'utility', label: 'Utility', options: utilities, value: utility, fallback: 'all', onChange: setUtility }),
              listItem({ id: 'type', label: 'Property Type', options: types, value: type, onChange: setType, allLabel: 'All Types' }),
              toggleItem({ id: 'estimated', label: 'Estimated Only', checked: estimated, onChange: setEstimated }),
            ]
          : undefined
      }
      period={period ? { presets, value: chosen, onChange: setChosen, firstMonth: '2024-01', lastMonth: '2026-09' } : undefined}
      view={view ? { value: layout, options: views, onChange: setLayout } : undefined}
      fold={fold}
      beforeWidth={searchWidth}
      actions={
        actions ? (
          <>
            <Button variant="outlined" startIcon={<Icon name="upload_file" />}>
              Import CSV
            </Button>
            <Button variant="contained">Invite</Button>
          </>
        ) : undefined
      }
      before={
        search ? (
          <TextField
            fullWidth
            placeholder="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            slotProps={{
              htmlInput: { 'aria-label': 'Search' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Icon name="search" />
                  </InputAdornment>
                ),
              },
            }}
          />
        ) : undefined
      }
    />
  );
}

/**
 * Kilowatt's `FilterBar`: the one filters bar every page uses. Each story sets the bar at a page's width
 * (`useContentWidth`, which AppShell does for `main`), since it folds by the page's width, not the window's.
 */
const meta = {
  title: 'Inputs/FilterBar',
  component: FilterBar,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['TextField', 'IconButton', 'Menu', 'MenuItem', 'Popover', 'Drawer', 'Tooltip', 'Button', 'ToggleButton', 'Select', 'Switch'] },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every filter on one row in order of importance, the period and the view at its right. A filter opens its own control under it. */
export const Full: Story = {
  render: () => (
    <AtPageWidth width={1000}>
      <Bar filters period view />
    </AtPageWidth>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('combobox', { name: 'Filters' })).toBeNull();
    const field = canvas.getByRole('combobox', { name: 'Property Type' });
    await userEvent.click(field);
    const popover = await screen.findByRole('dialog', { name: 'Property Type' });
    await expect(within(popover).getByRole('checkbox', { name: /Retail/ })).toBeDisabled();
    await userEvent.click(within(popover).getByRole('checkbox', { name: /Office/ }));
    await expect(field).toHaveValue('Office');
    // One Clear, the popover's, which sets the filter back to its all-value.
    await expect(within(popover).getAllByRole('button', { name: 'Clear' })).toHaveLength(1);
    await userEvent.click(within(popover).getByRole('button', { name: 'Clear' }));
    await expect(field).toHaveValue('All Types');
    await userEvent.click(within(popover).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  },
};

/** A yes or no is a toggle button, set in one click; it's a switch inside the Filters field. */
export const Toggle: Story = {
  render: () => (
    <AtPageWidth width={1000}>
      <Bar filters />
    </AtPageWidth>
  ),
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Estimated Only' });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  },
};

/** The period and the view alone stay on the right; with no view, the period sits at the right. */
export const PeriodAndView: Story = {
  name: 'Period and view',
  render: () => (
    <AtPageWidth width={880}>
      <Bar period view />
    </AtPageWidth>
  ),
};

/** The view is an outlined icon button showing the chosen view, which opens a menu of every view; a menu rather than a toggle, so there can be more than two. */
export const View: Story = {
  render: () => (
    <AtPageWidth width={880}>
      <Bar period view />
    </AtPageWidth>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'View: Dashboard' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Table' }));
    await expect(await canvas.findByRole('button', { name: 'View: Table' })).toBeVisible();
  },
};

/** Where they don't all fit, the least important fold into the Filters field, in order; it counts the set ones inside it, and opens them with Clear All and Done. */
export const PartlyFolded: Story = {
  name: 'Partly folded',
  render: () => (
    <AtPageWidth width={720}>
      <Bar filters period view />
    </AtPageWidth>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('combobox', { name: 'Utility' })).toBeVisible();
    await expect(canvas.queryByRole('combobox', { name: 'Property Type' })).toBeNull();
    const field = canvas.getByRole('combobox', { name: 'Filters' });
    await expect(field).toHaveValue('None');
    await userEvent.click(field);
    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(within(sheet).getByRole('switch', { name: 'Estimated Only' }));
    await userEvent.click(within(sheet).getByRole('checkbox', { name: /Office/ }));
    await expect(field).toHaveValue('2 set');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Clear All' }));
    await expect(field).toHaveValue('None');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull());
  },
};

/** On a phone every filter folds, and the field opens a bottom sheet across the window; the popover is for wider windows. */
export const FoldedOnPhone: Story = {
  name: 'Folded on a phone',
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: () => (
    <AtPageWidth width={343}>
      <Bar filters period view />
    </AtPageWidth>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Filters' }));
    const sheet = await screen.findByRole('dialog', { name: 'Filters' });
    await expect(sheet).toHaveClass('MuiDrawer-paper');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull());
  },
};

/** `fold` folds every filter into the Filters field at any width, at most 200px wide. */
export const AlwaysFolded: Story = {
  name: 'Always folded',
  render: () => (
    <AtPageWidth width={1000}>
      <Bar filters fold />
    </AtPageWidth>
  ),
  play: async ({ canvas }) => {
    const field = canvas.getByRole('combobox', { name: 'Filters' });
    await expect(field.closest('.MuiTextField-root')!.getBoundingClientRect().width).toBeLessThanOrEqual(200);
    await expect(canvas.queryByRole('combobox', { name: 'Property Type' })).toBeNull();
  },
};

/** `before` puts a control, a search field, at the row's start, taking its free width; every filter folds beside it and the bar leaves no margin under itself. */
export const WithSearch: Story = {
  name: 'With a search field',
  render: () => (
    <AtPageWidth width={880}>
      <Bar filters search />
    </AtPageWidth>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search' }), 'boiler');
    await userEvent.click(canvas.getByRole('combobox', { name: 'Filters' }));
    const popover = await screen.findByRole('dialog', { name: 'Filters' });
    // The popover fades in: wait for it before reading what it holds.
    await waitFor(() => expect(within(popover).getByRole('group', { name: 'Property Type' })).toBeVisible());
    await userEvent.click(within(popover).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull());
  },
};

/** `beforeWidth` gives the search field a least width: the filters that fit beside it stay on the row, the rest fold. */
export const WithSearchAndFilters: Story = {
  name: 'With a search field and filters on the row',
  render: () => (
    <AtPageWidth width={1000}>
      <Bar filters search searchWidth={240} />
    </AtPageWidth>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Search' })).toBeVisible();
    await expect(canvas.getByRole('combobox', { name: 'Utility' })).toBeVisible();
  },
};

/**
 * `actions`: the page's own buttons at the row's right end, after the period and before the view, which ends the row.
 * They never fold and stand 40px tall, as the fields do; the filters fit in the width left beside them.
 */
export const WithActions: Story = {
  name: 'With page actions',
  render: () => (
    <AtPageWidth width={1100}>
      <Bar filters period view actions />
    </AtPageWidth>
  ),
  play: async ({ canvas }) => {
    const invite = canvas.getByRole('button', { name: 'Invite' });
    await expect(invite.getBoundingClientRect().height).toBe(40);
    const view = canvas.getByRole('button', { name: 'View: Dashboard' });
    // The view ends the row, after the page's buttons.
    await expect(view.getBoundingClientRect().left).toBeGreaterThan(invite.getBoundingClientRect().left);
  },
};

/** On a narrow page the filters fold and the page's buttons wrap with the view to a row of their own. */
export const WithActionsNarrow: Story = {
  name: 'With page actions, narrow',
  render: () => (
    <AtPageWidth width={343}>
      <Bar filters view actions />
    </AtPageWidth>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Filters' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Import CSV' })).toBeVisible();
  },
};

/** Narrower still, the period takes a row of its own at full width. */
export const PeriodOwnRow: Story = {
  name: 'Period on its own row',
  render: () => (
    <AtPageWidth width={343}>
      <Bar filters period view />
    </AtPageWidth>
  ),
};
