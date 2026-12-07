import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CompactFigureCard, CompactFigureRow } from 'src/components/CompactFigureCard';
import { PlainFigure, SourceFigure, type FigureSource } from 'src/components/SourceFigure';

/** A made-up figure's source, one short line each. */
const source: FigureSource = {
  source: 'Utility bills',
  period: 'January–December 2025',
  calculation: 'The total of every bill in the period',
  scope: 'Every property in the current scope',
  coverage: '42 of 45 properties have a full year of bills',
  updated: 'Oct 27, 2026',
};

/**
 * Kilowatt's `CompactFigureCard` and `CompactFigureRow`: a page's headline figures in one short row, over the chart, map
 * or treemap they sum up.
 */
const meta = {
  title: 'Data display/Compact figure card',
  component: CompactFigureCard,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: {
    muiComponents: ['Card', 'CardContent', 'Grid', 'Typography'],
    // The dates are `text.tertiary`, below 4.5:1 by design decision (Rules → Typography, Three text colors).
    a11y: { context: { exclude: ['.MuiTypography-caption'] } },
  },
  args: { title: 'Total Cost', children: <SourceFigure title="Total Cost" value="$412,300" source={source} /> },
} satisfies Meta<typeof CompactFigureCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One card: the title over the figure, with no header bar. */
export const Basic: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Total Cost' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: '$412,300 USD, view details for Total Cost' })).toBeVisible();
  },
};

/** `subheader`: the figure's dates under a title that stays the same as they change. */
export const WithDates: Story = { name: 'With dates', args: { subheader: 'Jan 1 – Dec 31, 2025' } };

/** `icon`: the title's icon, in the secondary color. */
export const WithAnIcon: Story = { name: 'With an icon', args: { icon: 'bolt' } };

/** Three in a `CompactFigureRow`: side by side from `sm` of the page's width, stacked below it. */
export const Row: Story = {
  render: () => (
    <CompactFigureRow>
      <CompactFigureCard title="Total Cost" subheader="Jan 1 – Dec 31, 2025">
        <SourceFigure title="Total Cost" value="$412,300" source={source} />
      </CompactFigureCard>
      <CompactFigureCard title="Total Use" subheader="Jan 1 – Dec 31, 2025">
        <SourceFigure title="Total Use" value="2,696,400" unit="kWh" source={source} />
      </CompactFigureCard>
      <CompactFigureCard title="Properties" subheader="As of Dec 31, 2025">
        <PlainFigure value="45" />
      </CompactFigureCard>
    </CompactFigureRow>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('heading')).toHaveLength(3);
  },
};

/** Four in a `CompactFigureRow`, the page's data runner: a quarter each from `md` of the page's width, two by two from `sm`, stacked below it. */
export const RowOfFour: Story = {
  name: 'Row of four',
  render: () => (
    <CompactFigureRow>
      <CompactFigureCard title="Total Use">
        <SourceFigure title="Total Use" value="2,696,400" unit="kWh" source={source} />
      </CompactFigureCard>
      <CompactFigureCard title="Total Cost">
        <SourceFigure title="Total Cost" value="$412,300" source={source} />
      </CompactFigureCard>
      <CompactFigureCard title="Cost per Sq Ft">
        <SourceFigure title="Cost per Sq Ft" value="$3.03" unit="per sq ft" source={source} />
      </CompactFigureCard>
      <CompactFigureCard title="Properties">
        <PlainFigure value="45" />
      </CompactFigureCard>
    </CompactFigureRow>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('heading')).toHaveLength(4);
  },
};
