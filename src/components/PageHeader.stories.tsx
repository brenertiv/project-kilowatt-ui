import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CardHeader from '@mui/material/CardHeader';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { AppShell } from 'src/components/AppShell';
import { FilterBar } from 'src/components/FilterBar';
import { PageHeader } from 'src/components/PageHeader';
import type { Period, PeriodPreset } from 'src/components/PeriodPicker';
import { TabStrip } from 'src/components/TabStrip';
import { Icon } from 'src/icons';
import highpoint1 from 'src/fixtures/images/highpoint-1.jpg';

const company = { id: 'ridgeline', name: 'Ridgeline Logistics REIT' };
const sections = [{ id: 'home', label: 'Home', icon: 'home' as const }];
const cards = Array.from({ length: 12 }, (_, index) => `Metric ${index + 1}`);

/** The page's filters, in their priority order. */
function PageFilters() {
  const [type, setType] = useState('all');
  return (
    <FilterBar
      items={[
        {
          id: 'type',
          label: 'Property Type',
          set: type !== 'all',
          onClear: () => setType('all'),
          menu: {
            value: type,
            options: [
              { value: 'all', label: 'All' },
              { value: 'office', label: 'Office' },
            ],
            onChange: setType,
          },
        },
      ]}
    />
  );
}

const presets: PeriodPreset[] = [
  { id: 'ytd', label: 'Year to date', from: '2026-01', to: '2026-09' },
  { id: 'last-12', label: 'Last 12 months', from: '2025-10', to: '2026-09' },
];
const period = { presets, value: 'ytd', onChange: () => {}, firstMonth: '2024-01', lastMonth: '2026-09' };

const tabs = [
  { id: 'total', label: 'Total' },
  { id: 'by-property', label: 'By Property' },
  { id: 'comparison', label: 'Comparison' },
];

/**
 * Kilowatt's `PageHeader`: a page's title and period, that shrink to one pinned line as the page scrolls, with the tabs and filters under it. Each story
 * sets it in `AppShell`, which says what scrolls the page, above enough cards to scroll.
 */
const meta = {
  title: 'Layout/PageHeader',
  component: PageHeader,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: {
    muiComponents: ['Typography', 'Fade', 'Collapse', 'Avatar'],
    layout: 'fullscreen',
    // The shell fills the viewport, so the docs page shows each story in its own frame.
    docs: { story: { inline: false, height: '640px' } },
  },
  args: { title: 'Portfolio Energy and Emissions Summary' },
  render: (args) => (
    <AppShell company={company} sections={sections} section="home">
      <PageHeader {...args} />
      <Grid container spacing={1}>
        {cards.map((title) => (
          <Grid key={title} size={{ xs: 12, sm: 6 }}>
            <Card variant="outlined">
              <CardHeader title={title} />
              {/* Stands in for the card's content, so the page is long enough to scroll. */}
              <Box aria-hidden sx={{ height: 120 }} />
            </Card>
          </Grid>
        ))}
      </Grid>
      <Button sx={{ mt: 2 }}>Load More</Button>
    </AppShell>
  ),
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

const scrollPage = (canvasElement: HTMLElement, top: number) => {
  const main = canvasElement.querySelector('main');
  const scroller = main && main.scrollHeight > main.clientHeight ? main : document.scrollingElement;
  scroller?.scrollTo({ top, behavior: 'instant' });
};

/** The title stands alone, and scrolls away with the page; a one-line condensed title pins in its place. */
export const Default: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const heading = canvas.getByRole('heading', { level: 1 });
    const condensed = canvas.getAllByText(args.title).find((text) => text !== heading)!;
    await expect(heading).toBeVisible();
    await expect(condensed).not.toBeVisible();
    scrollPage(canvasElement, 600);
    await waitFor(() => expect(condensed).toBeVisible());
    scrollPage(canvasElement, 0);
    await waitFor(() => expect(condensed).not.toBeVisible());
  },
};

/** The page's own controls sit at the header's right, and at the condensed line's right once it's pinned, so they stay in reach. */
export const WithActions: Story = {
  args: {
    actions: (
      <Tooltip title="Settings">
        <IconButton aria-label="Settings">
          <Icon name="settings" />
        </IconButton>
      </Tooltip>
    ),
  },
};

/** The page's `FilterBar` sits under the condensed line in the same sticky band, with a divider under the band while it's pinned. */
export const WithFilters: Story = {
  args: { filters: <PageFilters /> },
};

/** The period, the tabs and the filters: all three pin with the condensed title, so the page's controls stay in reach. */
export const WithPeriodTabsAndFilters: Story = {
  name: 'With period, tabs and filters',
  args: { title: 'Usage and Cost', period, filters: <PageFilters /> },
  render: function Render(args) {
    const [value, setValue] = useState<Period>('ytd');
    const [tab, setTab] = useState('total');
    return (
      <AppShell company={company} sections={sections} section="home">
        <PageHeader
          {...args}
          period={{ ...period, value, onChange: setValue }}
          tabs={<TabStrip label="Usage and Cost" tabs={tabs} current={tab} onChoose={setTab} />}
        />
        <Grid container spacing={1}>
          {cards.map((title) => (
            <Grid key={title} size={{ xs: 12, sm: 6 }}>
              <Card variant="outlined">
                <CardHeader title={title} />
                {/* Stands in for the card's content, so the page is long enough to scroll. */}
                <Box aria-hidden sx={{ height: 120 }} />
              </Card>
            </Grid>
          ))}
        </Grid>
      </AppShell>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    // One period at a time: the pinned line's is hidden until it's pinned.
    const field = canvas.getByRole('combobox', { name: 'Period: Year to date' });
    const tab = canvas.getByRole('tab', { name: 'Comparison' });
    scrollPage(canvasElement, 600);
    await waitFor(() => expect(canvas.getAllByRole('combobox', { name: 'Period: Year to date' })).toHaveLength(2));
    await expect(canvas.getAllByRole('combobox', { name: 'Period: Year to date' })).toContain(field);
    // The tabs stay under the pinned line.
    await waitFor(() => expect(tab.getBoundingClientRect().top).toBeGreaterThanOrEqual(0));
    scrollPage(canvasElement, 0);
  },
};

/** `period` alone, at the title's right: the months it covers, with its name in the field's accessible name. */
export const WithPeriod: Story = {
  args: { title: 'Coverage', period },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Period: Year to date' })).toBeVisible();
  },
};

/** A report sets its title in `h1` (`titleVariant="h1"`); the condensed line is unchanged. */
export const Report: Story = {
  args: { title: 'Quarterly Energy Report', titleVariant: 'h1' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Quarterly Energy Report' })).toBeVisible();
  },
};

/**
 * At property scope the property's name follows the title, in `text.tertiary`, and its 40px photo stands before the title
 * until the header pins. Pinned, the condensed line names the property after the title, and the photo has gone (to the
 * scope button, with `ScopePicker`'s `hidePropertyPhoto`).
 */
export const WithProperty: Story = {
  args: { title: 'Energy and Emissions Summary', property: { name: 'Highpoint 1', photo: highpoint1 } },
  // The property's name is `text.tertiary`, below 4.5:1 by design decision (Rules → Typography, Three text colors).
  parameters: { a11y: { context: { exclude: ['.MuiTypography-inherit', 'h1 > span:last-child'] } } },
  play: async ({ canvas, canvasElement }) => {
    const heading = canvas.getByRole('heading', { level: 1 });
    await expect(heading).toHaveTextContent('Energy and Emissions SummaryHighpoint 1');
    const photo = heading.querySelector('img');
    await expect(photo).toBeVisible();
    const [, condensed] = canvas.getAllByText('Highpoint 1');
    await expect(condensed).not.toBeVisible();
    scrollPage(canvasElement, 600);
    await waitFor(() => expect(condensed).toBeVisible());
    await waitFor(() => expect(photo).not.toBeVisible());
  },
};

/**
 * A record's page at property scope (`item`): the page's name, the property's, then the record's, on the title's line and
 * the condensed line. The property's name gives way first, then the record's.
 */
export const WithItem: Story = {
  args: { title: 'Equipment', property: { name: 'Highpoint 1', photo: highpoint1 }, item: 'Rooftop Unit 3' },
  // The property's name is `text.tertiary`, below 4.5:1 by design decision (Rules → Typography, Three text colors).
  parameters: { a11y: { context: { exclude: ['.MuiTypography-inherit', 'h1 > span:nth-last-child(2)'] } } },
  play: async ({ canvas, canvasElement }) => {
    const heading = canvas.getByRole('heading', { level: 1 });
    await expect(heading).toHaveTextContent('EquipmentHighpoint 1Rooftop Unit 3');
    const [, condensed] = canvas.getAllByText('Rooftop Unit 3');
    await expect(condensed).not.toBeVisible();
    scrollPage(canvasElement, 600);
    await waitFor(() => expect(condensed).toBeVisible());
  },
};

/** `summary` sits on the title's line, after it: the page's AI summary chip, or a status. It scrolls away with the title. */
export const WithSummary: Story = {
  args: { summary: <Chip label="AI Summary" icon={<Icon name="chat" />} variant="outlined" onClick={() => {}} /> },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'AI Summary' })).toBeVisible();
  },
};

/** A report's `description` sits under the title in `body1` and `text.secondary`: the text the report is made of, the one line a title may have under it. */
export const WithDescription: Story = {
  args: { title: 'Quarterly Energy Report', titleVariant: 'h1', description: 'Energy use, cost and emissions for every property in scope, July to September 2026, against the same months a year earlier.' },
};

/** A report's or dashboard's `byline` sits under the header, as a chip or a line of who made it and when; it scrolls away with the header. */
export const WithByline: Story = {
  args: { title: 'Quarterly Energy Report', titleVariant: 'h1', byline: <Chip label="Northwind Holdings · Updated Oct 27, 2026" variant="outlined" /> },
};

/** On a phone the window scrolls, and the band pins under AppShell's sticky header. */
export const Phone: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  args: { period, filters: <PageFilters /> },
};
