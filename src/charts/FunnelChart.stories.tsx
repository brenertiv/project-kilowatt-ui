import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { FunnelChart } from 'src/charts/FunnelChart';
import { inCard } from 'src/stories/decorators';

/** Synthetic: how far a set of contacts got through signing in. */
const steps = [
  { label: 'Contacts', value: 240 },
  { label: 'Invited', value: 186 },
  { label: 'Signed In', value: 122 },
  { label: 'Active This Month', value: 74 },
];
const started = [
  { label: 'Contacts', value: 0 },
  { label: 'Invited', value: 0 },
  { label: 'Signed In', value: 0 },
  { label: 'Active This Month', value: 0 },
];

/**
 * Kilowatt's reference funnel: amCharts 5 through `useChart`, the steps left to right in the first series color.
 * Each story shows it in a `Card` under a `CardHeader`, as it ships.
 */
const meta = {
  title: 'Charts/Funnel',
  component: FunnelChart,
  tags: ['!autodocs'],
  decorators: [inCard],
  args: { steps, unit: 'contacts' },
} satisfies Meta<typeof FunnelChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** How many of a set reach each step: one color narrowing left to right, with each step's count and share as text under it. */
export const Steps: Story = {
  parameters: { card: { title: 'Contacts by Step' } },
  args: { summary: 'Of 240 contacts, 186 were invited, 122 signed in and 74 were active this month.' },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Of 240 contacts/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
    await expect(canvas.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['240 100%Contacts', '186 78%Invited', '122 51%Signed In', '74 31%Active This Month']);
  },
};

/** Nothing has entered the funnel yet: each count is 0 and its share a dash, never 0%. */
export const Empty: Story = {
  parameters: { card: { title: 'Contacts by Step' } },
  args: { steps: started, summary: 'No contacts yet, so none has reached a step.' },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('–')).toHaveLength(4);
  },
};
