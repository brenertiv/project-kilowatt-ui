import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { ColumnChart } from 'src/charts/ColumnChart';
import { DonutChart } from 'src/charts/DonutChart';
import { CompactFigureCard, CompactFigureRow } from 'src/components/CompactFigureCard';
import { PageHero } from 'src/components/PageHero';
import { PlainFigure, SourceFigure, type FigureSource } from 'src/components/SourceFigure';
import { TruncatedText } from 'src/components/TruncatedText';
import { useCardGrid } from 'src/components/cardGrid';
import { monthlySupplyDelivery } from 'src/fixtures/charts';
import { sites } from 'src/fixtures/maps';
import { SiteMap } from 'src/maps/SiteMap';

/** A made-up figure's source, one short line each. */
const source: FigureSource = {
  source: 'Utility bills',
  period: 'January–December 2025',
  calculation: 'The total of every bill in the period',
  scope: 'Every property in the current scope',
  coverage: '42 of 45 properties have a full year of bills',
  updated: 'Oct 27, 2026',
};

const usd = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const supplyCost = monthlySupplyDelivery.reduce((sum, row) => sum + row.supply, 0);
const deliveryCost = monthlySupplyDelivery.reduce((sum, row) => sum + row.delivery, 0);
const yearCost = supplyCost + deliveryCost;
const peakMonth = monthlySupplyDelivery.reduce((max, row) => (row.supply + row.delivery > max.supply + max.delivery ? row : max));

/** A portfolio's properties by type: synthetic counts. */
const propertyTypes = [
  { category: 'Office', value: 11 },
  { category: 'Mixed Use', value: 2 },
  { category: 'Retail', value: 2 },
];
const propertyTotal = propertyTypes.reduce((sum, row) => sum + row.value, 0);

/** The stacked hero's parts: a year of electricity cost, its lesser figures and the months it adds up from. */
const costChart = (
  <ColumnChart
    data={monthlySupplyDelivery}
    categoryField="month"
    series={[
      { field: 'supply', name: 'Supply', slot: 0 },
      { field: 'delivery', name: 'Delivery', slot: 0, striped: true },
    ]}
    stacked
    unit="USD"
    summary={`Electricity cost by month; it peaked in ${peakMonth.month}.`}
  />
);

/**
 * Kilowatt's `PageHero`: the top of a page, its lead figure and lesser figures over or beside the chart or map they sum
 * up, on plain and ruled cards with no surfaces of their own.
 */
const meta = {
  title: 'Layout/Page hero',
  component: PageHero,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Card', 'CardHeader', 'CardContent', 'Grid'] },
  args: {
    layout: 'stacked',
    lead: {
      title: 'Electricity Cost',
      subheader: 'Jan 1 – Dec 31, 2025',
      figure: <SourceFigure title="Electricity Cost" value={`$${usd.format(yearCost)}`} source={source} />,
    },
    figures: [
      { title: 'Supply', children: <SourceFigure title="Supply" value={`$${usd.format(supplyCost)}`} source={source} /> },
      { title: 'Delivery', children: <SourceFigure title="Delivery" value={`$${usd.format(deliveryCost)}`} source={source} /> },
      { title: 'Cost per Sq Ft', children: <SourceFigure title="Cost per Sq Ft" value="$3.03" unit="per sq ft" source={source} /> },
      { title: 'Properties Billed', children: <PlainFigure value="42" /> },
    ],
    visual: costChart,
  },
} satisfies Meta<typeof PageHero>;

export default meta;
type Story = StoryObj<typeof meta>;

/** `layout="stacked"`: the lead beside its figures, two by two (6 + 6), over the chart across the row (12). Nothing has a surface or a border; each lesser figure has a line over it. */
export const Stacked: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Electricity Cost' })).toBeVisible();
    await expect(canvas.getAllByRole('heading', { level: 3 })).toHaveLength(4);
    const figure = canvas.getByRole('figure', { name: /Electricity cost by month/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/** `layout="split"`: a lead that is a chart (a donut with its total in the middle), its figures under it (4), beside a map on an outlined card (8). */
export const Split: Story = {
  args: {
    layout: 'split',
    lead: {
      title: 'Property Types',
      chart: (
        <DonutChart
          data={propertyTypes}
          unit="properties"
          summary={`${propertyTotal} properties; office is the largest type, ${propertyTypes[0].value} of them.`}
        />
      ),
    },
    figures: [
      { title: 'Average Size', children: <SourceFigure title="Average Size" value="711,800" unit="sq ft" source={source} /> },
      { title: 'Average Age', children: <PlainFigure value="38" unit="years" /> },
    ],
    visual: <SiteMap sites={sites} unit="kWh" height={480} summary={`Property locations: ${sites.length} properties in Manhattan.`} />,
    visualSurface: 'outlined',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Property Types' })).toBeVisible();
    await expect(canvas.getAllByRole('heading', { level: 3 })).toHaveLength(2);
    await expect(canvas.getByRole('figure', { name: /Property locations/ })).toBeVisible();
  },
};

/** A figure card for the rows under the hero: outlined, as every card outside the hero is. */
function FigureCard({ title, value, unit }: { title: string; value: string; unit?: string }) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardHeader title={<TruncatedText>{title}</TruncatedText>} />
      <Stack sx={{ px: 2, pb: 2 }}>
        <PlainFigure value={value} unit={unit} />
      </Stack>
    </Card>
  );
}

const lowerCards = [
  { title: 'Open Work Orders', value: '18' },
  { title: 'Alerts', value: '7' },
  { title: 'Data Coverage', value: '94', unit: '%' },
];

/** The page's cards under the hero, laid out by the card grid. */
function LowerCards() {
  const { spans } = useCardGrid();
  const sizes = spans('figure', lowerCards.length);
  return (
    <Grid container spacing={1}>
      {lowerCards.map((card, i) => (
        <Grid key={card.title} size={sizes[i]}>
          <FigureCard {...card} />
        </Grid>
      ))}
    </Grid>
  );
}

/** A whole page's top: the data runner (`CompactFigureRow`), then the hero, then outlined cards from the card grid, 8px apart. */
export const OnAPage: Story = {
  name: 'On a page',
  render: (args) => (
    <Stack sx={{ gap: 1 }}>
      <CompactFigureRow>
        <CompactFigureCard title="Total Use">
          <SourceFigure title="Total Use" value="2,696,400" unit="kWh" source={source} />
        </CompactFigureCard>
        <CompactFigureCard title="Total Cost">
          <SourceFigure title="Total Cost" value={`$${usd.format(yearCost)}`} source={source} />
        </CompactFigureCard>
        <CompactFigureCard title="Emissions">
          <SourceFigure title="Emissions" value="812" unit="t CO₂e" source={source} />
        </CompactFigureCard>
        <CompactFigureCard title="Properties">
          <PlainFigure value="45" />
        </CompactFigureCard>
      </CompactFigureRow>
      <PageHero {...args} />
      <LowerCards />
    </Stack>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Electricity Cost' })).toBeVisible();
    await expect(canvas.getAllByRole('heading', { level: 3 })).toHaveLength(4);
    await expect(canvas.getByText('Open Work Orders')).toBeVisible();
  },
};
