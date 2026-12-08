import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen } from 'storybook/test';
import { Hint } from 'src/components/Hint';

/**
 * Kilowatt's `Hint`: a term with a one-sentence `Tooltip`, underlined dotted and focusable, so a reader can find out
 * what it means without leaving the page.
 */
const meta = {
  title: 'Data display/Hint',
  component: Hint,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Tooltip'] },
  args: { title: 'The months before Enertiv began collecting this property’s data.', children: 'Before Enertiv' },
} satisfies Meta<typeof Hint>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A term the reader may not know: the tooltip says what it means in one sentence, on hover and on keyboard focus. */
export const Basic: Story = {
  play: async ({ canvas, userEvent }) => {
    const term = canvas.getByText('Before Enertiv');
    await userEvent.tab();
    await expect(term).toHaveFocus();
    await expect(await screen.findByRole('tooltip')).toHaveTextContent('The months before Enertiv began collecting this property’s data.');
    await expect(term).toHaveAccessibleDescription('The months before Enertiv began collecting this property’s data.');
  },
};

/** In a sentence: the term keeps the sentence's type, and only the term is underlined. */
export const InASentence: Story = {
  name: 'In a sentence',
  args: { title: 'Energy use intensity: a year’s energy use divided by the floor area.', children: 'EUI' },
  render: (args) => (
    <Typography variant="body2" sx={{ maxWidth: '60ch' }}>
      Canal Works’ <Hint {...args} /> is 64.2 kBtu/ft², 8% below the median of its peers.
    </Typography>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('EUI')).toHaveAccessibleDescription('Energy use intensity: a year’s energy use divided by the floor area.');
  },
};
