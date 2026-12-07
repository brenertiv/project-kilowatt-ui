import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { MirrorChart } from 'src/charts/MirrorChart';
import { utilityUsageByControl } from 'src/fixtures/charts';
import { inCard } from 'src/stories/decorators';

const kBtu = new Intl.NumberFormat('en-US', { notation: 'compact' });
const rows = utilityUsageByControl.map(({ utility, landlord, tenant }) => ({
  category: utility,
  left: landlord,
  right: tenant,
}));
const landlordTotal = utilityUsageByControl.reduce((sum, { landlord }) => sum + landlord, 0);
const tenantTotal = utilityUsageByControl.reduce((sum, { tenant }) => sum + tenant, 0);
const noTenantSteam = rows.map((row) => (row.category === 'Steam' ? { category: row.category, left: row.left } : row));

/**
 * Kilowatt's reference mirror chart: amCharts 5 through `useChart`, two parts of one measure either side of 0.
 * Each story shows it in a `Card` under a `CardHeader`, as it ships.
 */
const meta = {
  title: 'Charts/Mirror',
  component: MirrorChart,
  tags: ['!autodocs'],
  decorators: [inCard],
  parameters: { card: { title: 'Utility Usage' } },
} satisfies Meta<typeof MirrorChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Utility usage by control: a row per utility, Landlord Controlled to the left of 0 and Tenant Controlled to the right, in one unit. */
export const UtilityUsage: Story = {
  name: 'Utility usage',
  args: {
    rows,
    leftName: 'Landlord Controlled',
    rightName: 'Tenant Controlled',
    unit: 'kBtu',
    summary: `Landlord-controlled usage is ${kBtu.format(landlordTotal)} kBtu and tenant-controlled usage ${kBtu.format(tenantTotal)} kBtu across ${rows.length} utilities.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Landlord-controlled usage/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/** A side with no data: the row draws no bar on that side and says No data beside 0, so a gap never reads as zero. */
export const NoData: Story = {
  name: 'No data',
  args: {
    rows: noTenantSteam,
    leftName: 'Landlord Controlled',
    rightName: 'Tenant Controlled',
    unit: 'kBtu',
    summary: `Landlord-controlled usage is ${kBtu.format(landlordTotal)} kBtu across ${rows.length} utilities; steam has no tenant-controlled data.`,
  },
};

/** A side left out on purpose, not missing: `rightEmpty` says why beside 0 (`Not in the filter`) in place of No data. */
export const LeftOut: Story = {
  name: 'Left out',
  args: {
    rows: rows.map(({ category, left }) => ({ category, left })),
    leftName: 'Landlord Controlled',
    rightName: 'Tenant Controlled',
    unit: 'kBtu',
    rightEmpty: 'Not in the filter',
    summary: `Landlord-controlled usage is ${kBtu.format(landlordTotal)} kBtu across ${rows.length} utilities; tenant-controlled usage is left out by the filter.`,
  },
};
