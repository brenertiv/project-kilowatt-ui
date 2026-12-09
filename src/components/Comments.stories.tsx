import { useState } from 'react';
import Box from '@mui/material/Box';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, within } from 'storybook/test';
import { CommentComposer, CommentList, Comments, type CommentEntry, type CommentPerson } from 'src/components/Comments';

// Invented people and comments.
const people: CommentPerson[] = [
  { id: 'u1', name: 'Riley Okafor' },
  { id: 'u2', name: 'Sam Lindqvist' },
  { id: 'u3', name: 'Morgan Ellis' },
];
const thread: CommentEntry[] = [
  { id: 'c1', by: 'Automated Message', at: new Date('2026-11-30T09:00:00'), text: 'Insight opened: weekend base load is 18% above the weekday night.', automated: true },
  { id: 'c2', by: 'Sam Lindqvist', at: new Date('2026-12-01T14:20:00'), text: 'The garage fans run on the weekday schedule. Checking the BMS.', mentions: ['u3'] },
  { id: 'c3', by: 'Morgan Ellis', at: new Date('2026-12-02T10:05:00'), text: 'Schedule changed on Friday. Photo of the panel attached.', attachments: ['panel-schedule.jpg'] },
];

/** Holds a thread in state as a drawer would: Save adds the comment at the top, or fails when `fail` is set. */
function Thread({ initial = thread, fail = false }: { initial?: CommentEntry[]; fail?: boolean }) {
  const [comments, setComments] = useState(initial);
  return (
    <Comments
      comments={comments}
      people={people}
      me="u1"
      onSave={(text, mentions, files) => {
        if (fail) return false;
        setComments([...comments, { id: `c${comments.length + 1}`, by: 'Riley Okafor', at: new Date('2026-12-08T16:30:00'), text, mentions, attachments: files }]);
        return true;
      }}
    />
  );
}

/**
 * Kilowatt's `Comments`: a work item's comments, the last section of its drawer. The composer, with Mention @ and
 * Files, then the thread, newest first.
 */
const meta = {
  title: 'Data display/Comments',
  component: Comments,
  subcomponents: { CommentComposer, CommentList },
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['TextField', 'Autocomplete', 'Button', 'Chip', 'Typography'] },
  args: { comments: thread, people, onSave: () => true },
  decorators: [
    (Story) => (
      // A drawer's width.
      <Box sx={{ width: 400, maxWidth: '100%' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof Comments>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A thread, newest first, under the composer; an automated entry is in secondary text. */
export const Default: Story = {
  render: () => <Thread />,
  play: async ({ canvas }) => {
    const items = within(canvas.getByRole('list', { name: 'Comments' })).getAllByRole('listitem');
    await expect(items[0]).toHaveTextContent('Schedule changed on Friday');
    await expect(items[2]).toHaveTextContent('Automated Message');
  },
};

/** Mention @ names whom the comment notifies; Save adds it at the top of the thread and clears the composer. */
export const Mention: Story = {
  render: () => <Thread />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Add Comment' }), 'Can you confirm the new schedule?');
    await userEvent.click(canvas.getByRole('combobox', { name: 'Mention @' }));
    // The person writing isn't offered.
    await expect(screen.queryByRole('option', { name: 'Riley Okafor' })).toBeNull();
    await userEvent.click(await screen.findByRole('option', { name: 'Morgan Ellis' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    const first = within(canvas.getByRole('list', { name: 'Comments' })).getAllByRole('listitem')[0];
    await expect(first).toHaveTextContent('Can you confirm the new schedule?');
    await expect(first).toHaveTextContent('Mentioned Morgan Ellis');
    await expect(canvas.getByRole('textbox', { name: 'Add Comment' })).toHaveValue('');
    await expect(canvas.getByRole('heading', { name: 'Comments (4)' })).toBeVisible();
  },
};

/** With no comments the thread says so; Save stays disabled until there's text or a file. */
export const Empty: Story = {
  render: () => <Thread initial={[]} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No comments yet.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

/** When the save doesn't go through, the composer keeps what was written, so it can be tried again. */
export const Failed: Story = {
  render: () => <Thread fail />,
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Add Comment' });
    await userEvent.type(field, 'Following up on Friday.');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(field).toHaveValue('Following up on Friday.');
  },
};
