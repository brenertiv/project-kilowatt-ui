import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { PersonCell, PropertyCell } from 'src/components/EntityCell';
import { HeaderLabel } from 'src/components/HeaderLabel';
import { members } from 'src/fixtures/people';
import highpoint1 from 'src/fixtures/images/highpoint-1.jpg';

/** Kilowatt's `PersonCell` and `PropertyCell`: a person or a property in a table cell, avatar first, then name · detail on one line. */
const meta = {
  title: 'Data display/EntityCell',
  component: PersonCell,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Avatar', 'Tooltip', 'Typography'] },
  args: { name: members[0].name, title: members[0].title },
  decorators: [
    (Story) => (
      <Card variant="outlined">
        <TableContainer>
          <Story />
        </TableContainer>
      </Card>
    ),
  ],
} satisfies Meta<typeof PersonCell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A person: a 32px round avatar of their initials, their name, and their title after it in secondary text. */
export const Person: Story = {
  render: () => (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell><HeaderLabel>Name</HeaderLabel></TableCell>
          <TableCell><HeaderLabel>Role</HeaderLabel></TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {members.slice(0, 4).map((member) => (
          <TableRow key={member.id}>
            <TableCell><PersonCell name={member.name} title={member.title} /></TableCell>
            <TableCell>{member.role === 'admin' ? 'Admin' : member.role === 'billing' ? 'Billing' : 'Operator'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText(members[0].name)).toBeVisible();
    await expect(canvas.getByText(members[0].title)).toBeVisible();
  },
};

/** A property: a 40px square photo, or the property icon without one, its name, and its address after it. */
export const Property: Story = {
  render: () => (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell><HeaderLabel>Property</HeaderLabel></TableCell>
          <TableCell align="right"><HeaderLabel>Meters</HeaderLabel></TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell><PropertyCell name="Highpoint 1" address="1600 Wynkoop Street, Denver, CO" photo={highpoint1} /></TableCell>
          <TableCell align="right">14</TableCell>
        </TableRow>
        <TableRow>
          <TableCell><PropertyCell name="Mesa Commons" address="410 Mesa Avenue, Tempe, AZ" /></TableCell>
          <TableCell align="right">6</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Mesa Commons')).toBeVisible();
  },
};

/** The name as a link: pass it as `children`, so it opens the person or property, and the row can open the same. */
export const Linked: Story = {
  render: () => (
    <Table>
      <TableBody>
        <TableRow>
          <TableCell>
            <PersonCell name={members[1].name} title={members[1].title}>
              <Link href="#person">{members[1].name}</Link>
            </PersonCell>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: members[1].name })).toHaveAttribute('href', '#person');
  },
};
