import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { ParetoChart } from 'src/charts/ParetoChart';
import { opportunities } from 'src/fixtures/charts';
import { clickColumn, hasColumns } from 'src/stories/chartClicks';
import { inCard } from 'src/stories/decorators';

const total = opportunities.reduce((sum, { savings }) => sum + savings, 0);
const sorted = [...opportunities].sort((a, b) => b.savings - a.savings);
const few = sorted.findIndex((_, i) => sorted.slice(0, i + 1).reduce((sum, { savings }) => sum + savings, 0) >= total * 0.8) + 1;

/**
 * Kilowatt's reference Pareto chart: amCharts 5 through `useChart`, amounts largest first with their cumulative share.
 * Each story shows it in a `Card` under a `CardHeader`, as it ships.
 */
const meta = {
  title: 'Charts/Pareto',
  component: ParetoChart,
  tags: ['!autodocs'],
  decorators: [inCard],
} satisfies Meta<typeof ParetoChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Annual savings per opportunity, largest first, with the cumulative share of the total and the 80% threshold. */
export const Opportunities: Story = {
  name: 'Savings by opportunity',
  parameters: { card: { title: 'Annual Savings by Opportunity' } },
  args: {
    data: opportunities,
    categoryField: 'opportunity',
    valueField: 'savings',
    name: 'Annual savings',
    unit: 'USD',
    summary: `${few} of ${opportunities.length} opportunities make up 80% of the annual savings on offer.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /make up 80%/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/** The same, with no threshold line: the cumulative share alone. */
export const NoThreshold: Story = {
  name: 'Without a threshold',
  parameters: { card: { title: 'Annual Savings by Opportunity' } },
  args: { ...Opportunities.args, threshold: null },
};

const rest = sorted.slice(6);
/** The six largest, then the rest grouped into Other, which is larger than some of them. */
const grouped = [...sorted.slice(0, 6), { opportunity: `Other (${rest.length})`, savings: rest.reduce((sum, { savings }) => sum + savings, 0) }];

/** The smallest items grouped into one, which stays last whatever its size: `otherLast`. */
export const OtherLast: Story = {
  name: 'Other last',
  parameters: { card: { title: 'Annual Savings by Opportunity' } },
  args: {
    ...Opportunities.args,
    data: grouped,
    otherLast: true,
    summary: `The six largest of ${opportunities.length} opportunities, with the other ${rest.length} grouped last.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /grouped last/ });
    await waitFor(() => expect(hasColumns(figure)).toBe(true));
  },
};

/** Each column opens its item: `onCategoryClick` hands back its row, so the page can narrow a list to it. */
export const OpenAnItem: Story = {
  name: 'Open an item',
  parameters: { card: { title: 'Annual Savings by Opportunity' } },
  args: { ...Opportunities.args, onCategoryClick: fn() },
  play: async ({ args, canvas }) => {
    const figure = canvas.getByRole('figure', { name: /make up 80%/ });
    await waitFor(() => expect(hasColumns(figure)).toBe(true));
    clickColumn(figure, 0);
    await expect(args.onCategoryClick).toHaveBeenCalledWith(expect.objectContaining({ opportunity: sorted[0].opportunity }));
  },
};
