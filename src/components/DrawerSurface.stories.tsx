import { useMemo, useState } from 'react';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { AppShell } from 'src/components/AppShell';
import { DetailSlotContext, useDetailSlot } from 'src/components/detailSlot';
import { DrawerSurface, type DrawerSurfaceProps } from 'src/components/DrawerSurface';
import { backSearch, closedSearch, DrawerRouterContext, DrawerTrailContext, itemParam, openedSearch, readUnder, steppedSearch, useDrawerRouter, useDrawerRun, useDrawerSteps } from 'src/components/drawerTrail';
import { PageHeader } from 'src/components/PageHeader';

const company = { id: 'ridgeline', name: 'Ridgeline Logistics REIT' };
const sections = [{ id: 'data', label: 'Data Health', icon: 'fact_check' as const }];

/** The issues the page lists, which the drawer steps through. */
const issues = [
  { id: 'gap', title: 'Missing Bill, March 2026', body: 'No bill covers March. The months either side were billed in full.' },
  { id: 'spike', title: 'Use Up 40% in April 2026', body: 'April is 40% over the same month a year earlier, with no change in occupancy.' },
  { id: 'overlap', title: 'Two Bills for May 2026', body: 'Two bills cover the same days in May, so the month is counted twice.' },
];
const ids = issues.map((issue) => issue.id);
/** The meter an issue links to: a surface over the issue. */
const meter = { id: 'meter-4471', title: 'Meter 4471' };

function Page({ surface }: { surface: DrawerSurfaceProps }) {
  const { search, replace } = useDrawerRouter();
  const { slot, detail, detailLabel } = useDetailSlot();
  useDrawerRun(ids);
  const item = new URLSearchParams(search).get(itemParam) ?? undefined;
  const { previous, next } = useDrawerSteps(item);
  const issue = issues.find(({ id }) => id === item);
  const back = backSearch(search);
  return (
    <DetailSlotContext value={slot}>
      <AppShell company={company} sections={sections} section="data" detail={detail} detailLabel={detailLabel}>
        <PageHeader title="Issues" />
        <List aria-label="Issues">
          {issues.map(({ id, title }) => (
            <ListItem key={id} disablePadding>
              <ListItemButton selected={id === item} onClick={() => replace(openedSearch(closedSearch(search), id))}>
                <ListItemText primary={title} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        {issue && (
          <DrawerSurface
            {...surface}
            key={issue.id}
            title={issue.title}
            open
            inUrl
            onClose={() => replace(closedSearch(search))}
            onPrevious={previous ? () => replace(steppedSearch(search, previous)) : undefined}
            onNext={next ? () => replace(steppedSearch(search, next)) : undefined}
            stepNoun="issue"
          >
            <Typography variant="body2">{issue.body}</Typography>
            <Button sx={{ mt: 2 }} onClick={() => replace(openedSearch(search, meter.id))}>
              Open Meter 4471
            </Button>
          </DrawerSurface>
        )}
        {item === meter.id && (
          <DrawerSurface open inUrl kind="Meter" scope="Highpoint 1" title={meter.title} onClose={() => replace(closedSearch(search))} onBack={back === undefined ? undefined : () => replace(back)}>
            <Typography variant="body2">The meter the bills are read against.</Typography>
          </DrawerSurface>
        )}
      </AppShell>
    </DetailSlotContext>
  );
}

/** Stands in for the app's router: the search string in state. */
function App({ start, surface }: { start: string; surface: DrawerSurfaceProps }) {
  const [search, setSearch] = useState(start);
  const router = useMemo(() => ({ search, replace: setSearch }), [search]);
  const name = (id: string) => issues.find((issue) => issue.id === id)?.title ?? meter.title;
  const item = new URLSearchParams(search).get(itemParam);
  return (
    <DrawerRouterContext value={router}>
      <DrawerTrailContext value={{ under: readUnder(search).map(name), current: item ? name(item) : undefined }}>
        <Page surface={surface} />
      </DrawerTrailContext>
    </DrawerRouterContext>
  );
}

/**
 * Kilowatt's `DrawerSurface`: one surface in the app's detail drawer. Each story holds the drawer's stack in a search
 * string, as the app's router does.
 */
const meta = {
  title: 'Surfaces/DrawerSurface',
  component: DrawerSurface,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: {
    muiComponents: ['Avatar', 'Button', 'Chip', 'IconButton', 'Link', 'Tabs', 'Dialog', 'Divider', 'Tooltip', 'Typography'],
    layout: 'fullscreen',
    // The shell fills the viewport, so the docs page shows each story in its own frame.
    docs: { story: { inline: false, height: '560px' } },
  },
  args: { open: true, kind: 'Issue', scope: 'Highpoint 1 · Electricity', title: 'Issue', onClose: () => {}, children: null },
  render: (args) => <App start="?item=spike" surface={args} />,
} satisfies Meta<typeof DrawerSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A surface opened from a page's list: its kind and scope, its title, and Previous and Next through the list. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    const drawer = await canvas.findByRole('complementary', { name: 'Issue: Use Up 40% in April 2026' });
    await waitFor(() => expect(within(drawer).getByRole('heading', { name: 'Use Up 40% in April 2026' })).toHaveFocus());
    await userEvent.click(within(drawer).getByRole('button', { name: 'Next Issue' }));
    const stepped = await canvas.findByRole('complementary', { name: 'Issue: Two Bills for May 2026' });
    await expect(within(stepped).getByRole('button', { name: 'Next Issue' })).toBeDisabled();
  },
};

/** A link inside the drawer opens over the surface it's in: Back, named for the surface under it, takes the steps' place and returns to it. */
export const Trail: Story = {
  render: (args) => <App start="?item=meter-4471&under=spike" surface={args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Back to Use Up 40% in April 2026' }));
    await waitFor(() => expect(canvas.getByRole('heading', { level: 2, name: 'Use Up 40% in April 2026' })).toBeVisible());
  },
};

/** `actions` sit in a footer, which stays put while the body scrolls. */
export const WithActions: Story = {
  name: 'With actions',
  args: { actions: <Button variant="contained">Assign</Button> },
};

/** `breadcrumbs` stand in place of the kind as the first chips, where they already say where the surface is. */
export const WithBreadcrumbs: Story = {
  name: 'With breadcrumbs',
  args: { breadcrumbs: ['Month', 'Electricity', 'Highpoint 1'] },
};

/**
 * A work item: its kind's icon in place of an image, its status after the kind, where it is (the property, then the
 * meter it is on, each a link to its page), the way to the meter's page, Details and Activity under the header, and a
 * footer that stays open with its task controls.
 */
export const WorkItem: Story = {
  name: 'Work item',
  args: {
    kind: 'Alert',
    scope: undefined,
    icon: 'notifications',
    chips: [{ label: 'Open', color: 'warning' }],
    orientation: { property: { label: 'Highpoint 1', onOpen: fn() }, object: { label: 'Meter 4471', onOpen: fn() } },
    viewPage: { label: 'View Meter', onClick: fn() },
    footer: (
      <>
        <Button variant="outlined">Add to Tasks</Button> <Button>Snooze</Button> <Button>Dismiss</Button>
      </>
    ),
  },
  render: function Render(args) {
    const [tab, setTab] = useState<'details' | 'activity'>('details');
    return <App start="?item=spike" surface={{ ...args, tabs: { value: tab, onChange: setTab, activityCount: 2 } }} />;
  },
  play: async ({ args, canvas, userEvent }) => {
    const drawer = await canvas.findByRole('complementary', { name: /^Alert/ });
    await userEvent.click(within(drawer).getByRole('button', { name: 'Meter 4471' }));
    await expect(args.orientation && 'object' in args.orientation && args.orientation.object?.onOpen).toHaveBeenCalledOnce();
    await userEvent.click(within(drawer).getByRole('tab', { name: 'Activity · 2' }));
    await expect(within(drawer).getByRole('tabpanel')).toHaveAccessibleName('Activity · 2');
    await expect(within(drawer).getByRole('button', { name: 'Add to Tasks' })).toBeVisible();
  },
};

/** Escape and the close button close the drawer. */
export const Closing: Story = {
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole('complementary', { name: /^Issue/ });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('complementary', { name: /^Issue/ })).toBeNull());
  },
};

/** On a phone the drawer is a full-screen sheet with the same content. */
export const Phone: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
};

/** Outside the app's shell there is no drawer, so the surface opens as MUI's `Dialog`. */
export const OutsideTheShell: Story = {
  name: 'Outside the shell',
  args: { title: 'Missing Bill, March 2026', onClose: fn(), children: <Typography variant="body2">No bill covers March.</Typography> },
  render: (args) => <DrawerSurface {...args} />,
  play: async ({ args, userEvent }) => {
    const dialog = await screen.findByRole('dialog', { name: 'Missing Bill, March 2026' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};
