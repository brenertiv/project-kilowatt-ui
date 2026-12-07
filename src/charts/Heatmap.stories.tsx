import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { Heatmap, type HeatmapCell } from 'src/charts/Heatmap';
import { monthNames, monthlyUseGrid, monthlyVariance, varianceBuildings } from 'src/fixtures/charts';
import { inCard } from 'src/stories/decorators';

const months = monthNames.slice(0, 10);
const worst = monthlyVariance.reduce((max, cell) => ((cell.value ?? -Infinity) > (max.value ?? -Infinity) ? cell : max));
const busiest = monthlyUseGrid.reduce((max, cell) => (cell.value > max.value ? cell : max));
const lowest = monthlyVariance.reduce((min, cell) => ((cell.value ?? Infinity) < (min.value ?? Infinity) ? cell : min));

/** A week of 15-minute demand at one synthetic site: 96 columns a day, high in working hours on weekdays. */
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const quarterHours = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);
const demand: HeatmapCell[] = weekdays.flatMap((row, day) =>
  quarterHours.map((column, i) => {
    const working = day < 5 && i >= 28 && i < 76;
    return { row, column, value: Math.round(working ? 180 + 40 * Math.sin((i - 28) / 15) : 60 + (i % 7) * 2) };
  }),
);

/** A month of daily use by week, starting on a Wednesday: the days before the first and after the last have no cell. */
const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'];
const daily: HeatmapCell[] = Array.from({ length: 30 }, (_, i) => {
  const place = i + 2;
  return { row: weeks[Math.floor(place / 7)], column: weekdays[place % 7], value: place % 7 >= 5 ? 3.1 + (i % 3) * 0.2 : 7.4 + (i % 5) * 0.3 };
});

/**
 * Kilowatt's reference heatmap: amCharts 5 through `useChart`, colored from the palette.
 * Each story shows it in a `Card` under a `CardHeader`, as it ships.
 */
const meta = {
  title: 'Charts/Heatmap',
  component: Heatmap,
  tags: ['!autodocs'],
  decorators: [inCard],
  args: { rows: varianceBuildings, columns: months },
} satisfies Meta<typeof Heatmap>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A deviation from a midpoint, buildings by month: more energy than last year, the worse side, in `error`,
 * less in `chart.neutral`, each cell at an opacity of its change over `cap`, fading to the card at no change.
 * Cells with no data or still loading are hatched, and say so in their tooltip.
 */
export const Diverging: Story = {
  parameters: { card: { title: 'Energy Use Against Last Year' } },
  args: {
    cells: monthlyVariance,
    unit: '%',
    cap: 15,
    sides: ['Less than 2025', 'More than 2025'],
    summary: `Most buildings used less energy than in 2025; ${worst.row} used ${worst.value}% more in ${worst.column}. 120 Wall Street has no data before April.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /used less energy/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
    await expect(canvas.getByText(/Less than 2025/)).toBeVisible();
  },
};

/**
 * Where less is worse, such as occupancy: `worse="below"` puts `error` under 0 and `chart.neutral` over it,
 * and `sides` and the legend's gradient still read left to right, lower to higher.
 */
export const WorseBelow: Story = {
  parameters: { card: { title: 'Occupancy Against Last Year' } },
  args: {
    cells: monthlyVariance,
    unit: '%',
    cap: 15,
    worse: 'below',
    sides: ['Lower than 2025', 'Higher than 2025'],
    summary: `Most buildings were less occupied than in 2025; ${lowest.row} fell most, ${lowest.value}% in ${lowest.column}.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /less occupied/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
    await expect(canvas.getByText(/Lower than 2025/)).toBeVisible();
  },
};

/**
 * A comparison where neither side is worse, such as heating degree days against last year: `worse="none"` puts
 * `chart.diverging` under and over 0, brand blue below and parchment above, so direction shows without a status.
 */
export const Comparison: Story = {
  parameters: { card: { title: 'Heating Degree Days Against Last Year' } },
  args: {
    cells: monthlyVariance,
    unit: '%',
    cap: 15,
    worse: 'none',
    sides: ['Fewer than 2025', 'More than 2025'],
    summary: `Most sites had fewer heating degree days than in 2025; ${worst.row} had ${worst.value}% more in ${worst.column}.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /fewer heating degree days/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
    await expect(canvas.getByText(/Fewer than 2025/)).toBeVisible();
  },
};

/** A magnitude, buildings by month: `scale="sequential"`, `chart.sequential[3]` at each cell's place in the range, with the range at the legend's ends. */
export const Sequential: Story = {
  parameters: { card: { title: 'Energy Use by Month' } },
  args: {
    cells: monthlyUseGrid,
    unit: 'MWh',
    scale: 'sequential',
    summary: `${busiest.row} used the most energy, ${busiest.value} MWh in ${busiest.column}; every building peaked in summer.`,
  },
};

/**
 * Many columns, such as a week of 15-minute readings: `dense` writes only the column labels that fit and draws the cells
 * with no gap between them, so the pattern reads as one surface.
 */
export const Dense: Story = {
  parameters: { card: { title: 'Demand by Time of Day' } },
  args: {
    rows: weekdays,
    columns: quarterHours,
    cells: demand,
    unit: 'kW',
    scale: 'sequential',
    dense: true,
    summary: 'Demand runs near 200 kW from 7 a.m. to 7 p.m. on weekdays and stays near 60 kW at night and on weekends.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Demand runs near 200 kW/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * A calendar of days by week: `sparse` leaves a row and column with no cell bare, since the days before the month began
 * are outside what the chart covers, not missing data, which would be hatched.
 */
export const Sparse: Story = {
  parameters: { card: { title: 'Daily Energy Use' } },
  args: {
    rows: weeks,
    columns: weekdays,
    cells: daily,
    unit: 'MWh',
    scale: 'sequential',
    sparse: true,
    summary: 'Weekdays used 7 to 9 MWh a day and weekends about 3 MWh.',
  },
};

/**
 * Opening a cell: `onCellClick` is called with a cell that has a value, and those cells take a hand pointer. It is pointer
 * only, so pair it with a control or a table row that opens the same thing.
 */
export const OpenACell: Story = {
  name: 'Open a cell',
  parameters: { card: { title: 'Daily Energy Use' } },
  args: { ...Sparse.args, onCellClick: fn() },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Weekdays used/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};
