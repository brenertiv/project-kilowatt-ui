import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Icon } from 'src/icons';

/**
 * MUI's `Tooltip`, used as MUI documents it. Kilowatt has no wrapper: the theme keeps it inside the scrolling area of
 * what it describes and hides it while that is covered (Foundations → MUI departures).
 */
const meta = {
  title: 'Data display/Tooltip',
  component: Tooltip,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Tooltip'] },
  args: {
    title: 'Refresh Readings',
    children: (
      <IconButton aria-label="Refresh Readings">
        <Icon name="refresh" />
      </IconButton>
    ),
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Names an icon button on hover and keyboard focus. */
export const Basic: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('button', { name: 'Refresh Readings' }));
    await expect(await screen.findByRole('tooltip')).toHaveTextContent('Refresh Readings');
  },
};

/** On something at the edge of a scrolling area, the tooltip shifts to stay inside it rather than spilling over what's beside it. */
export const AtAnEdge: Story = {
  name: 'At an edge',
  args: { title: 'Every reading from this meter since it was installed, by day', open: true },
  render: (args) => (
    <Box data-testid="area" tabIndex={0} role="region" aria-label="Readings" sx={{ width: 360, height: 160, ml: 10, overflow: 'auto', border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
      <Tooltip {...args} />
    </Box>
  ),
  play: async ({ canvas }) => {
    const tooltip = await screen.findByRole('tooltip');
    const area = canvas.getByTestId('area').getBoundingClientRect();
    await waitFor(() => expect(tooltip.getBoundingClientRect().left).toBeGreaterThanOrEqual(area.left));
  },
};

/** Scrolled under a sticky header, the anchor can't be seen, so its tooltip hides until it can. */
export const HiddenWhenCovered: Story = {
  name: 'Hidden when covered',
  args: { open: true },
  render: (args) => (
    <Box data-testid="area" tabIndex={0} role="region" aria-label="Readings" sx={{ width: 360, height: 200, overflow: 'auto', border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 1, bgcolor: 'background.level3', p: 2 }}>
        <Typography>Filters</Typography>
      </Box>
      <Box sx={{ height: 600, p: 2 }}>
        <Tooltip {...args} />
      </Box>
    </Box>
  ),
  play: async ({ canvas }) => {
    const tooltip = await screen.findByRole('tooltip');
    await waitFor(() => expect(tooltip).toBeVisible());
    canvas.getByTestId('area').scrollTop = 48;
    await waitFor(() => expect(tooltip).not.toBeVisible());
    canvas.getByTestId('area').scrollTop = 0;
    await waitFor(() => expect(tooltip).toBeVisible());
  },
};
