import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { CellLine, CellText } from 'src/components/CellText';
import { HeaderLabel } from 'src/components/HeaderLabel';

/** Kilowatt's `CellText` and `CellLine`: a table cell's text on one line, cut past 28ch and faded, with the full text in a tooltip. */
const meta = {
  title: 'Data display/CellText',
  component: CellText,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Tooltip', 'Typography'] },
  args: { children: 'Rooftop Unit 3' },
  render: (args) => (
    <Card variant="outlined">
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><HeaderLabel>Equipment</HeaderLabel></TableCell>
              <TableCell align="right"><HeaderLabel>Open Items</HeaderLabel></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell><CellText {...args} /></TableCell>
              <TableCell align="right">2</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  ),
} satisfies Meta<typeof CellText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Text that fits shows whole, with no tooltip and no tab stop. */
export const Fits: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Rooftop Unit 3')).not.toHaveAttribute('tabindex');
  },
};

/** Text past about four words is cut at 28ch and fades out; the full text is in a tooltip on hover and keyboard focus. */
export const Cut: Story = {
  args: { children: 'Replace the failed economizer actuator on the rooftop unit before the cooling season' },
  play: async ({ args, canvas, userEvent }) => {
    const text = canvas.getByText(args.children);
    await waitFor(() => expect(text).toHaveAttribute('tabindex', '0'));
    await userEvent.tab();
    await expect(await screen.findByRole('tooltip')).toHaveTextContent(args.children);
  },
};

/** `CellLine`: a value and what qualifies it on one line, the detail in secondary text after a middle dot. */
export const WithDetail: Story = {
  name: 'With detail',
  render: () => (
    <Card variant="outlined">
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><HeaderLabel>Meter</HeaderLabel></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>
                <CellLine detail="Electricity, Tenant Submeter">Meter 4410-B</CellLine>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Meter 4410-B')).toBeVisible();
    await expect(canvas.getByText('Electricity, Tenant Submeter')).toBeVisible();
  },
};
