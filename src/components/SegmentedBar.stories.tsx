import CardContent from '@mui/material/CardContent';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { workOrderStatusIntents, workOrderTypeSlots } from 'src/charts/meanings';
import { SegmentedBar } from 'src/components/SegmentedBar';
import { workOrdersByStatus, workOrdersByType } from 'src/fixtures/charts';
import { inCard } from 'src/stories/decorators';

/** Statuses by their API names, shown in sentence case, each colored by its intent. */
const byStatus = workOrdersByStatus.map(({ status, count }) => ({
  label: status.charAt(0) + status.slice(1).toLowerCase(),
  value: count,
  status: workOrderStatusIntents[status],
}));
const byType = workOrdersByType.map(({ type, count }) => ({ label: type, value: count, slot: workOrderTypeSlots[type] }));
/** A positive part and its negative: leased units in slot 0, brand blue, and vacant units in `chart.seriesShade`, a shade off the card. */
const occupancy = [
  { label: 'Leased', value: 412, slot: 0 },
  { label: 'Vacant', value: 38, negative: true },
];

/** A palette CSS variable in the active scheme, as the browser computes a color (`rgb(r, g, b)`), for comparing with a computed style. */
const paletteColor = (name: string) => {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(`--mui-palette-${name}`).trim();
  return `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
};
/** The legend dot beside a part's name. */
const dot = (name: HTMLElement) => name.previousElementSibling as HTMLElement;
/** A legend item's place in the bar's order, left to right, from its name. */
const place = (name: HTMLElement) => Number(getComputedStyle(name.closest('li') as HTMLElement).order);

/**
 * Kilowatt's `SegmentedBar`: the parts of one whole in a single bar, with a legend of values and shares.
 * Each story shows it in a `Card`, under `CardContent`, as it ships.
 */
const meta = {
  title: 'Charts/Segmented bar',
  component: SegmentedBar,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Box', 'ButtonBase', 'Typography'] },
  decorators: [
    (Story) => (
      <CardContent sx={{ pt: 0 }}>
        <Story />
      </CardContent>
    ),
    inCard,
  ],
  args: { unit: 'work orders' },
} satisfies Meta<typeof SegmentedBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Colored by status: each status takes its intent from `workOrderStatusIntents`, and statuses that need no
 * one's attention are `neutral`. Parts with no value stay in the legend; the legend names every part, so
 * the shared neutral color is never the only way to tell them apart.
 */
export const ByStatus: Story = {
  parameters: { card: { title: 'Work Orders by Status' } },
  args: { segments: byStatus, label: 'Work orders by status' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('figure', { name: 'Work orders by status' })).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(byStatus.length);
    await expect(canvas.getByText('Requires attention')).toBeVisible();
  },
};

/** Colored by meaning: each work-order type takes its series `slot` from `workOrderTypeSlots`, so it's the same color as on every other chart. */
export const ByType: Story = {
  parameters: { card: { title: 'Open Work Orders by Type' } },
  args: { segments: byType, label: 'Open work orders by type' },
};

/**
 * A positive part and its negative: the positive takes brand blue (slot 0) or aquaverde (slot 1), and the `negative`
 * takes `chart.seriesShade`, a shade darker than the card, after it, so only the positive reads as data.
 */
export const PositiveAndNegative: Story = {
  parameters: { card: { title: 'Units by Occupancy' } },
  args: { segments: occupancy, unit: 'units', label: 'Units by occupancy' },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await waitFor(() => expect(getComputedStyle(dot(canvas.getByText('Leased'))).backgroundColor).toBe(paletteColor('chart-series-0')));
    await expect(getComputedStyle(dot(canvas.getByText('Vacant'))).backgroundColor).toBe(paletteColor('chart-seriesShade'));
    // The positive part first, then its negative.
    await expect(place(canvas.getByText('Leased'))).toBeLessThan(place(canvas.getByText('Vacant')));
  },
};

/** The same bar in the dark scheme: the negative part is a shade lighter than the card, and still follows its positive. */
export const PositiveAndNegativeDark: Story = {
  ...PositiveAndNegative,
  globals: { scheme: 'dark' },
  play: async ({ canvas }) => {
    await waitFor(() => expect(document.documentElement).toHaveClass('dark'));
    await waitFor(() => expect(getComputedStyle(dot(canvas.getByText('Leased'))).backgroundColor).toBe(paletteColor('chart-series-0')));
    await expect(getComputedStyle(dot(canvas.getByText('Vacant'))).backgroundColor).toBe(paletteColor('chart-seriesShade'));
    // A pair doesn't reverse in dark: the positive part first, then its negative.
    await expect(place(canvas.getByText('Leased'))).toBeLessThan(place(canvas.getByText('Vacant')));
  },
};

/** Properties by their energy rating, in the order a list under the bar reads in, with the unrated drawn hatched. */
const byRating = [
  { label: 'Above Median', value: 14, status: 'success' as const },
  { label: 'Near Median', value: 9, status: 'warning' as const },
  { label: 'Below Median', value: 6, status: 'error' as const },
  { label: 'Not Rated', value: 4, unjudged: 'hatched' as const },
];

/**
 * A part the bar's question can't be asked of: `unjudged` draws it without a fill, `hatched` in `chart.neutral`
 * (or `outlined`), as a chart draws an item that doesn't count. It still has its value and share in the legend.
 */
export const Unjudged: Story = {
  parameters: { card: { title: 'Properties by Rating' } },
  args: { segments: byRating, unit: 'properties', label: 'Properties by rating', inOrder: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not Rated')).toBeVisible();
    await expect(getComputedStyle(dot(canvas.getByText('Not Rated'))).backgroundImage).toContain('repeating-linear-gradient');
  },
};

/** `inOrder` keeps the parts in the order given, in both schemes, when a list under the bar reads in that order. */
export const InOrder: Story = {
  parameters: { card: { title: 'Properties by Rating' } },
  args: { segments: byRating.slice(0, 3), unit: 'properties', label: 'Properties by rating', inOrder: true },
  play: async ({ canvas }) => {
    await expect(place(canvas.getByText('Above Median'))).toBe(place(canvas.getByText('Below Median')));
    const names = canvas.getAllByRole('listitem').map((item) => item.textContent);
    await expect(names[0]).toContain('Above Median');
    await expect(names[2]).toContain('Below Median');
  },
};

/** `large` for a bar that leads a page: 24px tall, with room for longer names in its legend. */
export const Large: Story = {
  parameters: { card: { title: 'Work Orders by Status' } },
  args: { segments: byStatus, label: 'Work orders by status', large: true },
};

/**
 * `onSelect` makes each legend entry a button that opens what it counts, called with the part's label; a part
 * that counts nothing is disabled. It's the bar's keyboard way in: the segments themselves aren't controls.
 */
export const Selectable: Story = {
  parameters: { card: { title: 'Open Work Orders by Type' } },
  args: { segments: [...byType, { label: 'Installation', value: 0, slot: 4 }], label: 'Open work orders by type', onSelect: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const [first] = byType;
    await userEvent.click(canvas.getByRole('button', { name: new RegExp(first.label) }));
    await expect(args.onSelect).toHaveBeenCalledWith(first.label);
    await expect(canvas.getByRole('button', { name: /Installation/ })).toBeDisabled();
  },
};

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** `formatValue` writes each legend value, here dollars with their sign; the default is a whole number. */
export const FormattedValues: Story = {
  parameters: { card: { title: 'Estimated Savings by Status' } },
  args: {
    segments: [
      { label: 'Open', value: 48200, status: 'warning' },
      { label: 'Implemented', value: 31750, status: 'success' },
      { label: 'Dismissed', value: 12400, status: 'neutral' },
    ],
    unit: 'in estimated savings',
    label: 'Estimated savings by status',
    formatValue: (value: number) => currency.format(value),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/\$48,200/)).toBeVisible();
  },
};
