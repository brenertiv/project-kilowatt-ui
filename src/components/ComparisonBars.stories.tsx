import CardContent from '@mui/material/CardContent';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { ComparisonBars } from 'src/components/ComparisonBars';
import { inCard } from 'src/stories/decorators';

/** Stands in for opening a property's detail; the Ranked story's play function checks it. */
const openProperty = fn();

/** Synthetic properties and their use, out of order. */
const use: [string, number | undefined][] = [
  ['Cedar Annex', 18_200], ['Harbor Point', 96_400], ['Lakeside Commons', 61_250], ['Maple Court', undefined], ['Northwind Tower', 142_800], ['Pine Court', 9_450],
  ['Ridgeline Plaza', 74_100], ['Riverside Lofts', 33_700], ['Elm Street Labs', 52_300], ['Summit House', 27_900], ['Orchard Yard', 12_600], ['Granite Works', 45_500],
];

/**
 * Kilowatt's `ComparisonBars`: figures as labelled bars, one against a neutral baseline or a total's items ranked
 * largest first. Each story shows it in a `Card`, under `CardContent`, as it ships.
 */
const meta = {
  title: 'Charts/Comparison bars',
  component: ComparisonBars,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Box', 'Button', 'ButtonBase', 'Stack', 'Tooltip', 'Typography'] },
  decorators: [
    (Story) => (
      <CardContent sx={{ pt: 0 }}>
        <Story />
      </CardContent>
    ),
    inCard,
  ],
  args: { unit: 'kWh', label: 'Electricity use, this period and a year earlier' },
} satisfies Meta<typeof ComparisonBars>;

export default meta;
type Story = StoryObj<typeof meta>;

/** This period against the same months a year earlier: the period that is the point in the first series color, the baseline neutral. */
export const AgainstLastYear: Story = {
  parameters: { card: { title: 'Electricity Use' } },
  args: {
    rows: [
      { label: 'Jan–Jun 2026', value: 412_300 },
      { label: 'Jan–Jun 2025', value: 455_800, neutral: true },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list', { name: 'Electricity use, this period and a year earlier' })).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await expect(canvas.getByText('455,800 kWh')).toBeVisible();
  },
};

/** A period with no figure draws an outline in its color and says No data, so a missing year never reads as zero. */
export const NoData: Story = {
  parameters: { card: { title: 'Electricity Use' } },
  args: {
    rows: [
      { label: 'Jan–Jun 2026', value: 412_300 },
      { label: 'Jan–Jun 2025', neutral: true },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No data')).toBeVisible();
  },
};

/** `ranked`: a total's items, largest first, each with its share; ten show before Show All, and a row with `onOpen` is a button. */
export const Ranked: Story = {
  parameters: { card: { title: 'Electricity Use by Property' } },
  args: {
    label: 'Electricity use by property, June 2026, largest first',
    ranked: true,
    rows: use.map(([label, value]) => ({ label, value, onOpen: () => openProperty(label), openLabel: `View June details for ${label}` })),
  },
  play: async ({ canvas, userEvent }) => {
    openProperty.mockClear();
    const rows = canvas.getAllByRole('listitem');
    await expect(rows).toHaveLength(10);
    await expect(rows[0]).toHaveTextContent('Northwind Tower');
    await userEvent.click(canvas.getByRole('button', { name: /^Harbor Point: 96,400 kWh · 17%/ }));
    await expect(openProperty).toHaveBeenCalledWith('Harbor Point');
    await userEvent.click(canvas.getByRole('button', { name: 'Show All 12' }));
    const listed = canvas.getAllByRole('listitem');
    await expect(listed).toHaveLength(12);
    await expect(listed[11]).toHaveTextContent('Maple Court');
  },
};

/** Synthetic properties by type, for a chart that filters the page. */
const byType = [
  { label: 'Office', value: 24 },
  { label: 'Retail', value: 11 },
  { label: 'Multifamily', value: 8 },
];

/**
 * `onRowClick`: each row is a toggle button that hands its row back, so the page can narrow to it (a filter);
 * the chosen row's `pressed` sets its `aria-pressed` and a selected tint.
 */
export const FilterRows: Story = {
  parameters: { card: { title: 'Properties by Type' } },
  args: {
    unit: 'properties',
    label: 'Properties by type',
    rows: byType.map((row) => ({ ...row, pressed: row.label === 'Retail' })),
    onRowClick: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: /^Retail/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: /^Office/ }));
    await expect(args.onRowClick).toHaveBeenCalledWith(expect.objectContaining({ label: 'Office' }));
  },
};
