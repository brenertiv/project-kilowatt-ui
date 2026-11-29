import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AgentIcon } from 'src/components/AgentIcon';

/** Kilowatt's `AgentIcon`: the agent's animated mark, beside the words that say whose note it is. */
const meta = {
  title: 'Data display/AgentIcon',
  component: AgentIcon,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Box'] },
  render: (args) => (
    <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
      <AgentIcon {...args} />
      <Typography variant="body2">Enertiv Agent</Typography>
    </Stack>
  ),
} satisfies Meta<typeof AgentIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Idle, the default: the dots drift along their rings while the agent waits. */
export const Idle: Story = {
  play: async ({ canvasElement }) => {
    // Decorative: the words beside it carry the meaning.
    await expect(canvasElement.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  },
};

/** Thinking: the rings spin while the agent works. The change from idle blends. */
export const Thinking: Story = { args: { state: 'thinking' } };

/** At 24px, the size beside a line of text, as `NextStep` and the header's page note set it. */
export const Small: Story = { args: { size: 24 } };
