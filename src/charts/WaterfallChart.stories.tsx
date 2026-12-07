import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { WaterfallChart } from 'src/charts/WaterfallChart';
import { costBridge, savingsBridge } from 'src/fixtures/charts';
import { inCard } from 'src/stories/decorators';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const august = costBridge[0].value ?? 0;
const september = costBridge.reduce((sum, { value, total }) => (total ? sum : sum + (value ?? 0)), august);
const identified = savingsBridge[0].value ?? 0;
const realised = savingsBridge.reduce((sum, { value, total }) => (total ? sum : sum + (value ?? 0)), identified);

/**
 * Kilowatt's reference waterfall chart: amCharts 5 through `useChart`, its changes colored by which way is worse.
 * Each story shows it in a `Card` under a `CardHeader`, as it ships.
 */
/** Synthetic energy use by property, last year to this year: two properties share a name, and two steps are data only one year has. */
const useByProperty = [
  { label: '2025', value: 18_420, total: true },
  { id: 'p-1', label: 'Harbor Point', value: 640 },
  { id: 'p-2', label: 'Harbor Point', value: -310 },
  { label: 'Mill Street', value: -520 },
  { label: 'New Data', value: 410, gap: true },
  { label: 'Missing Data', value: -280, gap: true },
  { label: '2026', total: true },
];

/** Synthetic cost change by property across a portfolio of fourteen. */
const manyProperties = [
  { label: 'Sep 2025', value: 1_018_400, total: true },
  ...['Alder', 'Birch', 'Cedar', 'Dogwood', 'Elm', 'Fir', 'Gum', 'Hazel', 'Ivy', 'Juniper', 'Kauri', 'Larch', 'Maple', 'Nyssa'].map((name, i) => ({
    label: `${name} Court`,
    value: (i % 3 === 0 ? -1 : 1) * (2_400 + i * 610),
  })),
  { label: 'Sep 2026', total: true },
];

const meta = {
  title: 'Charts/Waterfall',
  component: WaterfallChart,
  tags: ['!autodocs'],
  decorators: [inCard],
} satisfies Meta<typeof WaterfallChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A cost bridge: last month's utility cost, what moved it (rate, weather, consumption, properties added and sold), and this month's. Increases are worse, so they take `error`. */
export const CostBridge: Story = {
  name: 'Cost bridge',
  parameters: { card: { title: 'What Changed Utility Cost' } },
  args: {
    steps: costBridge,
    unit: 'USD',
    worse: 'increase',
    summary: `Utility cost rose from ${usd.format(august)} in August to ${usd.format(september)} in September 2026, mostly from properties added and a higher rate, offset by milder weather and properties sold.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Utility cost rose/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/** Savings from identified to realised, with subtotals between: each drop is savings lost, so decreases are worse and take `error`. */
export const SavingsStages: Story = {
  name: 'Savings by stage',
  parameters: { card: { title: 'Savings From Identified to Realised' } },
  args: {
    steps: savingsBridge,
    unit: 'USD',
    worse: 'decrease',
    summary: `Of ${usd.format(identified)} in annual savings identified, ${usd.format(realised)} is realised; the largest drop is the ${usd.format(310_000)} dismissed.`,
  },
};

/**
 * Two properties of one name keep their own columns with `id`, and `gap` steps (New Data, Missing Data) are what only
 * one year has data for: hatched in `chart.neutral` whichever way they go, so they read as neither a rise nor a fall.
 */
export const DataGaps: Story = {
  name: 'Data gaps',
  parameters: { card: { title: 'What Changed Energy Use' } },
  args: {
    steps: useByProperty,
    unit: 'MWh',
    worse: 'increase',
    summary: 'Energy use rose from 18,420 MWh in 2025 to 18,360 MWh in 2026 by property; 410 MWh is new data and 280 MWh is data missing this year.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /new data/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * What stands under the columns: `onStepHover` gives the step under the pointer by its place in `steps`, and none when
 * it leaves; `onPlot` gives the plot's left edge and width, for a step's description under its column to line up with.
 */
export const StepUnderThePointer: Story = {
  name: 'Step under the pointer',
  parameters: { card: { title: 'What Changed Utility Cost' } },
  args: { ...CostBridge.args, onStepHover: fn(), onPlot: fn() },
  play: async ({ args, canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Utility cost rose/ });
    await waitFor(() => expect(args.onPlot).toHaveBeenCalled());
    await expect(figure.querySelector('canvas')).not.toBeNull();
  },
};

/** A bridge of many steps: `minStepWidth` keeps each step at least that wide, and the chart scrolls sideways in its place, by keyboard too. */
export const ManySteps: Story = {
  name: 'Many steps',
  parameters: { card: { title: 'What Changed Utility Cost' } },
  args: {
    steps: manyProperties,
    unit: 'USD',
    worse: 'increase',
    minStepWidth: 64,
    summary: 'Utility cost by property, September 2025 to September 2026, across fourteen properties.',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: /across fourteen properties/ })).toHaveAttribute('tabindex', '0');
  },
};
