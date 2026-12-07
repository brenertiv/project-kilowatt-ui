import { useState } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { AppShell } from 'src/components/AppShell';
import { PageHeader } from 'src/components/PageHeader';
import { PageNote, PageNoteButton, PageNoteHost, usePageNotes } from 'src/components/PageNote';
import { Icon } from 'src/icons';

const note = { note: '3 of 12 properties have no named contact', state: '3 of 12 properties have no named contact. Reports for them go to the account owner.' };

/**
 * Kilowatt's `PageNoteButton`: a page's note in the app's header, closed to the agent's mark until it's hovered, focused
 * or tapped. `PageNote` hands a page's note to the header.
 */
const meta = {
  title: 'Data display/PageNote',
  component: PageNoteButton,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['ButtonBase', 'IconButton', 'Tooltip', 'Typography'] },
  args: { note, onAsk: () => {}, onDismiss: () => {} },
  render: (args) => (
    // The header's 56px row, with the button centred in it.
    <Stack direction="row" sx={{ height: (theme) => theme.spacing(7), justifyContent: 'flex-end', alignItems: 'center' }}>
      <PageNoteButton {...args} />
    </Stack>
  ),
} satisfies Meta<typeof PageNoteButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Closed, it is the agent's 26px mark alone, with no fill or edge. Hover, keyboard focus or a tap opens it over the row. */
export const Closed: Story = {
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Show Enertiv Agent' });
    await userEvent.hover(button);
    await waitFor(() => expect(canvas.getByText(note.note)).toBeVisible());
    await userEvent.unhover(button);
    await waitFor(() => expect(canvas.queryByText(note.note)).toBeNull());
  },
};

/** Pressing the open note asks the agent about it: `onAsk` gets the note and the whole state. */
export const Ask: Story = {
  args: { onAsk: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.click(await canvas.findByRole('button', { name: /^Ask Enertiv about this/ }));
    await expect(args.onAsk).toHaveBeenCalledWith(note);
  },
};

const step = 'Add a contact to each of them in People, starting with the largest.';

/** `step`: what to do first, under the note in `text.secondary`, on one line while the card widens and up to three once it has. Asking sends it with the note. */
export const WithStep: Story = {
  name: 'With a step',
  args: { note: { ...note, step }, onAsk: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    await expect(await canvas.findByText(step)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: `Ask Enertiv about this Enertiv Agent note: ${note.note} ${step}` }));
    await expect(args.onAsk).toHaveBeenCalledWith({ ...note, step });
  },
};

/** Dismiss turns page recommendations off; the app keeps the setting that turns them back on. */
export const Dismiss: Story = {
  args: { onDismiss: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.click(await canvas.findByRole('button', { name: 'Dismiss and Turn Off Page Recommendations' }));
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

const company = { id: 'ridgeline', name: 'Ridgeline Logistics REIT' };
const sections = [{ id: 'home', label: 'Home', icon: 'home' as const }];

/** In the app: a page hands its note over with `PageNote`, and the header shows it first among its actions. */
export const InTheHeader: Story = {
  name: 'In the header',
  parameters: {
    layout: 'fullscreen',
    // The shell fills the viewport, so the docs page shows the story in its own frame.
    docs: { story: { inline: false, height: '320px' } },
  },
  render: function Render(args) {
    const { notice, note: shown } = usePageNotes();
    const [on, setOn] = useState(true);
    return (
      <PageNoteHost value={{ notice }}>
        <AppShell
          company={company}
          sections={sections}
          section="home"
          headerEnd={
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              {on && shown && <PageNoteButton key={shown.state} note={shown} onAsk={args.onAsk} onDismiss={() => setOn(false)} />}
              <Tooltip title="Ask Enertiv">
                <IconButton aria-label="Ask Enertiv">
                  <Icon name="chat" />
                </IconButton>
              </Tooltip>
            </Stack>
          }
        >
          <PageHeader title="Properties" />
          <PageNote state={note.state} />
          <Box>
            <Typography>Placeholder for the Properties page.</Typography>
          </Box>
        </AppShell>
      </PageNoteHost>
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Show Enertiv Agent' })).toBeVisible();
  },
};
