import Avatar from '@mui/material/Avatar';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableRow from '@mui/material/TableRow';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { EnertivAvatar } from 'src/components/EnertivAvatar';
import { PersonAvatar } from 'src/components/PersonAvatar';
import { members } from 'src/fixtures/people';
import highpoint1 from 'src/fixtures/images/highpoint-1.jpg';

/**
 * MUI's `Avatar`, used as MUI documents it, and Kilowatt's `PersonAvatar`, a person's initials beside their name. The
 * theme gives an avatar with no image a surface and text that read (Foundations → MUI departures).
 */
const meta = {
  title: 'Data display/Avatar',
  component: Avatar,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Avatar'] },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Initials, in the theme's neutral: `background.level0` under `text.primary`. */
export const Initials: Story = {
  args: { children: 'HP', 'aria-label': 'Harbor Point', role: 'img' },
  // On a card: the avatar's surface is the page's own, so it would disappear on a bare page.
  decorators: [
    (Story) => (
      <Card variant="outlined" sx={{ p: 2, width: 'fit-content' }}>
        <Story />
      </Card>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Harbor Point' })).toBeVisible();
  },
};

/** An image, with its `alt`: a property's photo. */
export const Image: Story = { args: { src: highpoint1, alt: 'Harbor Point from the street', variant: 'rounded' } };

/** `PersonAvatar` beside a name in a table: one neutral color for everyone, hidden from screen readers, since the name is read. */
export const Person: Story = {
  render: () => (
    <Card variant="outlined" sx={{ maxWidth: 400 }}>
      <TableContainer>
        <Table aria-label="People">
          <TableBody>
            {members.slice(0, 4).map(({ id, name, title }) => (
              <TableRow key={id}>
                <TableCell component="th" scope="row">
                  <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                    <PersonAvatar name={name} />
                    {name}
                  </Stack>
                </TableCell>
                <TableCell>{title}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('rowheader', { name: members[0].name })).toBeVisible();
  },
};

/** A synthetic task list, assigned to people and to Enertiv Team. */
const assignees = [
  { task: 'Upload the March bill', assignee: 'Enertiv Team' },
  { task: 'Confirm the floor area', assignee: members[0].name },
];

/** The assignee column of a task list: Enertiv Team takes `EnertivAvatar`, people take `PersonAvatar`. */
const AssigneeTable = () => (
  <Card variant="outlined" sx={{ maxWidth: 400 }}>
    <TableContainer>
      <Table aria-label="Tasks">
        <TableBody>
          {assignees.map(({ task, assignee }) => (
            <TableRow key={task}>
              <TableCell component="th" scope="row">
                {task}
              </TableCell>
              <TableCell>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  {assignee === 'Enertiv Team' ? <EnertivAvatar /> : <PersonAvatar name={assignee} />}
                  {assignee}
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  </Card>
);

/** Enertiv Team where a person would be: `EnertivAvatar`, Enertiv's mark in black on light, beside the team's name. */
export const EnertivTeam: Story = {
  render: () => <AssigneeTable />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('cell', { name: 'Enertiv Team' })).toBeVisible();
  },
};

/** In dark, `EnertivAvatar` draws Enertiv's mark in white, so it holds its contrast on the dark surfaces. */
export const EnertivTeamDark: Story = {
  name: 'Enertiv Team, dark',
  globals: { scheme: 'dark' },
  render: () => <AssigneeTable />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('cell', { name: 'Enertiv Team' })).toBeVisible();
  },
};
