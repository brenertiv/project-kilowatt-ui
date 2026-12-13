import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, screen, waitFor, within } from 'storybook/test';
import { AppShell, type AppShellCompany, type AppShellItemAction, type AppShellSection } from 'src/components/AppShell';
import { RecordDrawer } from 'src/components/RecordDrawer';
import { useContentUp } from 'src/components/contentWidth';
import { ScopePicker, type Scope, type ScopeGroup, type ScopeProperty } from 'src/components/ScopePicker';
import { Icon } from 'src/icons';
import highpoint1 from 'src/fixtures/images/highpoint-1.jpg';
import { sampleRecord } from 'src/fixtures/records';

/** The portfolio the scope picker in the header chooses from. */
const scopeProperties: ScopeProperty[] = [
  { id: '120-broadway', name: '120 Broadway', city: 'New York, NY' },
  { id: '350-park', name: '350 Park Avenue', city: 'New York, NY' },
  { id: '55-water', name: '55 Water Street', city: 'New York, NY' },
  { id: 'highpoint-1', name: 'Highpoint 1', city: 'Denver, CO', image: highpoint1 },
  { id: 'mesa-commons', name: 'Mesa Commons', city: 'Phoenix, AZ' },
];
const scopeGroups: ScopeGroup[] = [
  { id: 'east', name: 'East Region', propertyIds: ['120-broadway', '350-park', '55-water'] },
  { id: 'west', name: 'West Region', propertyIds: ['highpoint-1', 'mesa-commons'] },
];

/** The sections, each with its pages, in the rail's order: Notifications first, My Account alone at the end. Tenant Billing and Maintenance are Missing: the account doesn't have them, so no panel; they're left out on phones. */
const sections: AppShellSection[] = [
  {
    id: 'notifications',
    label: 'Notifications',
    icon: 'notifications',
    count: 10,
    badge: '10 unread',
    panel: {
      headerAction: { label: 'Notification Preferences', icon: 'settings', onClick: () => {} },
      items: [
        { id: 'all', label: 'All Unread', icon: 'inbox' },
        { id: 'insights', label: 'Insights', icon: 'lightbulb' },
        { id: 'activity', label: 'Activity', icon: 'schedule' },
        { id: 'property-alerts', label: 'Property Alerts', icon: 'warning' },
        { id: 'data-health', label: 'Data Health', icon: 'fact_check' },
        { id: 'app-updates', label: 'App Updates', icon: 'info' },
      ],
    },
  },
  {
    id: 'workspace',
    label: 'Home',
    icon: 'home',
    panel: {
      actions: (
        <Button variant="outlined" fullWidth startIcon={<Icon name="add" />} sx={{ justifyContent: 'flex-start' }}>
          New
        </Button>
      ),
      filter: {
        label: 'Filter by Type',
        options: [
          { value: 'dashboard', label: 'Dashboards' },
          { value: 'report', label: 'Reports' },
          { value: 'plan', label: 'Plans' },
        ],
      },
      items: [
        {
          id: 'reporting-readiness',
          label: 'Reporting Readiness',
          secondary: 'Dashboard',
          kind: 'dashboard',
          icon: 'table_rows',
        },
        {
          id: 'energy-esg-summary',
          label: 'Energy and ESG Summary',
          secondary: 'Report',
          kind: 'report',
          icon: 'bar_chart',
        },
        {
          id: 'emissions-energy',
          label: 'Emissions and Energy',
          secondary: 'Dashboard',
          kind: 'dashboard',
          icon: 'table_rows',
        },
        {
          id: 'decarbonization-plan',
          label: 'Decarbonization Plan',
          secondary: 'Plan',
          kind: 'plan',
          icon: 'trending_down',
        },
      ],
    },
  },
  {
    id: 'assets',
    label: 'Portfolio',
    icon: 'location_city',
    panel: {
      items: [
        { id: 'overview', label: 'Overview', icon: 'dashboard' },
        { id: 'properties', label: 'Properties', icon: 'apartment', count: 48 },
        { id: 'areas', label: 'Areas', icon: 'layers' },
        { id: 'equipment', label: 'Equipment', icon: 'devices' },
        { id: 'utilities', label: 'Utilities', icon: 'receipt_long' },
        { id: 'analysis', label: 'Analysis', icon: 'bar_chart' },
        { id: 'files', label: 'Files', icon: 'folder' },
      ],
    },
  },
  {
    id: 'data-sources',
    label: 'Data Sources',
    icon: 'hub',
    panel: {
      items: [
        { id: 'overview', label: 'Overview', icon: 'dashboard' },
        { id: 'meters', label: 'Meters', icon: 'speed' },
        { id: 'utility-accounts', label: 'Utility Accounts', icon: 'link' },
        { id: 'sensors', label: 'Sensors', icon: 'sensors' },
        { id: 'energy-star', label: 'ENERGY STAR', icon: 'verified' },
        { id: 'weather', label: 'Weather', icon: 'partly_cloudy_day' },
      ],
    },
  },
  {
    id: 'people',
    label: 'People',
    icon: 'group',
    panel: {
      items: [
        { id: 'team', label: 'Team', icon: 'group' },
        { id: 'tenants', label: 'Tenants', icon: 'apartment' },
        { id: 'partners', label: 'Partners', icon: 'link' },
        { id: 'contacts', label: 'Property Contacts', icon: 'contact_page' },
      ],
    },
  },
  { id: 'tenant-billing', label: 'Tenant Billing', icon: 'receipt_long', missing: true, hideOnPhone: true },
  { id: 'maintenance', label: 'Maintenance', icon: 'build', missing: true, hideOnPhone: true },
  {
    id: 'account',
    label: 'My Account',
    initials: 'MC',
    placement: 'end',
    panel: {
      colorScheme: true,
      items: [
        { id: 'profile', label: 'Profile', icon: 'person' },
        { id: 'preferences', label: 'Preferences', icon: 'tune' },
        { id: 'notification-settings', label: 'Notification Preferences', icon: 'notifications' },
        { id: 'entitlements', label: 'Modules and Entitlements', icon: 'view_column' },
        { id: 'help', label: 'Help and Support', icon: 'help' },
      ],
    },
  },
];

/** Home's workspaces as their panel shows them: the type by its named icon, one generating, one pinned, each with its actions. */
const workspaceActions = (pinned: boolean): AppShellItemAction[] => [
  pinned
    ? { id: 'unpin', label: 'Unpin', icon: 'keep_off', onClick: () => {} }
    : { id: 'pin', label: 'Pin to Top', icon: 'push_pin', onClick: () => {} },
  { id: 'archive', label: 'Archive', icon: 'archive', onClick: () => {} },
  { id: 'delete', label: 'Delete', icon: 'delete', destructive: true, onClick: () => {} },
];
const homeSections: AppShellSection[] = sections.map((section) =>
  section.id === 'workspace' && section.panel
    ? {
        ...section,
        panel: {
          ...section.panel,
          filter: {
            label: 'Type',
            inline: true,
            options: [
              { value: 'dashboard', label: 'Dashboards' },
              { value: 'report', label: 'Reports' },
              { value: 'plan', label: 'Plans' },
            ],
          },
          items: [
            { id: 'energy-overview', label: 'Energy Overview', kind: 'dashboard', icon: 'dashboard', iconLabel: 'Dashboard', pinned: true, actions: workspaceActions(true) },
            { id: 'quarterly-report', label: 'Quarterly Report', kind: 'report', icon: 'description', iconLabel: 'Report', busy: true, actions: workspaceActions(false) },
            { id: 'emissions-tracker', label: 'Emissions Tracker', kind: 'dashboard', icon: 'dashboard', iconLabel: 'Dashboard', actions: workspaceActions(false) },
            { id: 'decarbonization-plan', label: 'Decarbonization Plan', kind: 'plan', icon: 'trending_down', iconLabel: 'Plan', actions: workspaceActions(false) },
          ],
        },
      }
    : section,
);

/** Home's workspaces in three parts by type, each with a plus that starts a new one of that type; Plans has none yet. */
const groupedSections = (onAdd: (type: string) => void): AppShellSection[] =>
  sections.map((section) =>
    section.id === 'workspace' && section.panel
      ? {
          ...section,
          panel: {
            actions: section.panel.actions,
            items: [],
            groups: [
              {
                id: 'reports',
                label: 'Reports',
                add: { label: 'New Report', onClick: () => onAdd('report') },
                items: [
                  { id: 'utility-spend-review', label: 'Utility Spend Review', icon: 'description', pinned: true },
                  { id: 'annual-energy-statement', label: 'Annual Energy Statement', icon: 'description' },
                ],
              },
              {
                id: 'dashboards',
                label: 'Dashboards',
                add: { label: 'New Dashboard', onClick: () => onAdd('dashboard') },
                items: [
                  { id: 'carbon-watch', label: 'Carbon Watch', icon: 'dashboard' },
                  { id: 'meter-coverage', label: 'Meter Coverage', icon: 'dashboard' },
                ],
              },
              { id: 'plans', label: 'Plans', add: { label: 'New Plan', onClick: () => onAdd('plan') }, items: [] },
            ],
          },
        }
      : section,
  );

/** A drawn mark for a sample company, as a data URI: a light one for white tiles and one for dark surfaces. */
const sampleLogo = (ink: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M8 36 20 14l8 12 5-7 7 17Z" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/></svg>`,
  )}`;

/** The companies the person belongs to; the first is the one they're in. */
const companies: AppShellCompany[] = [
  { id: 'ridgeline', name: 'Ridgeline Logistics REIT', detail: 'Admin' },
  { id: 'harbor-point', name: 'Harbor Point Residential', detail: 'Member' },
  { id: 'summit', name: 'Summit Office Partners', detail: 'Member' },
];



/**
 * Kilowatt's `AppShell`: the frame every Enertiv page sits in, built from MUI's `List`, `Drawer`,
 * `AppBar` and `IconButton`, with a drill-down menu on phones (the Phone stories). The stories hold the
 * current section, page and company in state, as an app's router would, and fill the page with a placeholder.
 */
const meta = {
  title: 'Layout/AppShell',
  component: AppShell,
  tags: ['!autodocs'],
  parameters: {
    // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
    muiComponents: [
      'AppBar',
      'Drawer',
      'Paper',
      'List',
      'ListItemButton',
      'IconButton',
      'TextField',
      'Dialog',
      'Badge',
      'Tooltip',
      'Avatar',
      'ToggleButton',
      'ToggleButtonGroup',
      'Menu',
      'MenuItem',
      'Slide',
      'Select',
      'CircularProgress',
    ],
    layout: 'fullscreen',
    // The shell fills the viewport, so the docs page shows each story in its own frame.
    docs: { story: { inline: false, height: '640px' } },
  },
  args: {
    company: companies[0],
    companies,
    sections,
    section: 'workspace',
    children: null,
  },
  render: function Render(args) {
    const firstPage = (id: string) => {
      const panel = args.sections.find((item) => item.id === id)?.panel;
      return panel?.items[0]?.id ?? panel?.groups?.[0]?.items[0]?.id;
    };
    const [section, setSection] = useState(args.section);
    const [page, setPage] = useState(firstPage(args.section));
    const [assistantOpen, setAssistantOpen] = useState(args.asideOpen ?? false);
    const [assistantDocked, setAssistantDocked] = useState(args.asideDocked ?? true);
    // The aside docks or floats beside the page, at `md` and up; on phones it's a bottom sheet.
    const wide = useMediaQuery(useTheme().breakpoints.up('md'));
    const [company, setCompany] = useState(args.company);
    const [scope, setScope] = useState<Scope>({ level: 'portfolio' });
    // On phones the header has room for an icon, not the label.
    const phone = useMediaQuery(useTheme().breakpoints.down('md'));
    const current = args.sections.find((item) => item.id === section);
    const title = current?.panel?.items.find((item) => item.id === page)?.label ?? current?.label;
    return (
      <AppShell
        {...args}
        company={company}
        onCompanyChange={(id) => setCompany(companies.find((item) => item.id === id) ?? company)}
        section={section}
        page={page}
        onSectionChange={(id) => {
          setSection(id);
          setPage(firstPage(id));
        }}
        onPageChange={(id, sectionId) => {
          setSection(sectionId);
          setPage(id);
        }}
        headerStart={
          <ScopePicker groups={scopeGroups} properties={scopeProperties} value={scope} onChange={setScope} />
        }
        headerEnd={
          phone ? (
            <IconButton
              aria-label="Ask Enertiv"
              aria-pressed={assistantOpen}
              onClick={() => setAssistantOpen(!assistantOpen)}
            >
              <Icon name="bolt" />
            </IconButton>
          ) : (
            <Button
              variant={assistantOpen ? 'contained' : 'text'}
              startIcon={<Icon name="bolt" />}
              aria-pressed={assistantOpen}
              onClick={() => setAssistantOpen(!assistantOpen)}
            >
              Ask Enertiv
            </Button>
          )
        }
        aside={
          <Stack sx={{ height: '100%' }}>
            {/* Floating, the header is the drag handle. */}
            <Stack
              direction="row"
              data-drag-handle={wide && !assistantDocked ? '' : undefined}
              sx={{ alignItems: 'center', justifyContent: 'space-between', p: 2, pr: 1 }}
            >
              <Typography variant="h5" component="h2">
                Ask Enertiv
              </Typography>
              <Stack direction="row">
                {wide && (
                  <IconButton
                    aria-label={assistantDocked ? 'Undock Ask Enertiv' : 'Dock Ask Enertiv'}
                    onClick={() => setAssistantDocked(!assistantDocked)}
                  >
                    <Icon name={assistantDocked ? 'zoom_out_map' : 'zoom_in_map'} />
                  </IconButton>
                )}
                <IconButton aria-label="Close Ask Enertiv" onClick={() => setAssistantOpen(false)}>
                  <Icon name="close" />
                </IconButton>
              </Stack>
            </Stack>
            <Typography variant="body2" color="textSecondary" sx={{ px: 2 }}>
              Placeholder for the assistant.
            </Typography>
          </Stack>
        }
        asideOpen={assistantOpen}
        asideDocked={assistantDocked}
        asideLabel="Ask Enertiv"
        onAsideClose={() => setAssistantOpen(false)}
      >
        {args.children ?? (
          <Box sx={{ maxWidth: '65ch' }}>
            <Typography variant="h3" component="h1" gutterBottom>
              {title}
            </Typography>
            <Typography color="textSecondary">
              Placeholder for the {title} page at {company.name}.
            </Typography>
          </Box>
        )}
      </AppShell>
    );
  },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A section with pages: the rail with Notifications first and Search above My Account in its foot, the section panel with a New action, the header and the page. */
export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Energy and ESG Summary/ }));
    await expect(canvas.getByRole('button', { name: /^Energy and ESG Summary/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Energy and ESG Summary');
  },
};

/** Panel rows can carry a count, such as the properties in scope; choosing a section in the rail swaps the panel. */
export const PanelCounts: Story = {
  args: { section: 'assets' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('navigation', { name: 'Portfolio' })).toHaveTextContent('48');
    await userEvent.click(canvas.getByRole('button', { name: 'People' }));
    await expect(canvas.getByRole('navigation', { name: 'People' })).toBeVisible();
  },
};

/** Notifications is a section like the others, the rail's first, with its unread count; its panel groups notifications by kind, with its preferences as the panel's header action. */
export const Notifications: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 10 unread' }));
    await expect(canvas.getByRole('button', { name: 'Notifications, 10 unread' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.click(
      within(canvas.getByRole('navigation', { name: 'Notifications' })).getByRole('button', { name: 'Data Health' }),
    );
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Data Health');
    await expect(
      within(canvas.getByRole('navigation', { name: 'Notifications' })).getByRole('button', {
        name: 'Notification Preferences',
      }),
    ).toBeVisible();
  },
};

/** My Account follows the same pattern, alone at the bottom of the rail with `placement: 'end'`, with the person's initials for its icon; its panel holds the Light, Dark and System appearance control. */
export const Account: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'My Account' }));
    const panel = canvas.getByRole('navigation', { name: 'My Account' });
    await expect(within(panel).getByRole('button', { name: /^Profile/ })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(within(panel).getByRole('button', { name: 'Dark' }));
    await expect(within(panel).getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
    await expect(document.documentElement).toHaveClass('dark');
    await userEvent.click(within(panel).getByRole('button', { name: 'Light' }));
    await expect(document.documentElement).toHaveClass('light');
  },
};

/** A Missing section, one the account doesn't have: the circled plus (`add_circle`) in the disabled color, its name as its tooltip, no badge and no panel; it opens its upgrade page. */
export const Missing: Story = {
  args: { section: 'tenant-billing' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('navigation', { name: 'Tenant Billing' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Dock Navigation' })).toBeNull();
    const maintenance = canvas.getByRole('button', { name: 'Maintenance. Opens the upgrade page' });
    await userEvent.hover(maintenance);
    await expect(await screen.findByRole('tooltip')).toHaveTextContent(/^Maintenance$/);
    await userEvent.click(maintenance);
    await expect(maintenance).toHaveAttribute('aria-current', 'page');
  },
};

/** On a section with no panel, nothing is docked, though the panel was left docked: hovering a rail item floats that section's panel, as undocked. */
export const NothingDocked: Story = {
  args: { section: 'tenant-billing' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('button', { name: 'Data Sources' }));
    await expect(await canvas.findByRole('navigation', { name: 'Data Sources' })).toBeVisible();
  },
};

/** The panel undocked, for more room: hovering a rail item floats that section's panel inside the frame. The header keeps no panel buttons; clicking the current section's rail item opens its panel, whose Dock Navigation puts it back. */
export const PanelUndocked: Story = {
  args: { defaultPanelOpen: false },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('navigation', { name: 'Home' })).toBeNull();
    await userEvent.hover(canvas.getByRole('button', { name: 'Data Sources' }));
    const panel = await canvas.findByRole('navigation', { name: 'Data Sources' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Meters' }));
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Meters');
    await expect(canvas.queryByRole('navigation', { name: 'Data Sources' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Dock Navigation' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Data Sources' }));
    const pinned = await canvas.findByRole('navigation', { name: 'Data Sources' });
    await userEvent.click(within(pinned).getByRole('button', { name: 'Dock Navigation' }));
    await expect(canvas.getByRole('navigation', { name: 'Data Sources' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse Navigation' }));
    await expect(canvas.queryByRole('navigation', { name: 'Data Sources' })).toBeNull();
  },
};

/** Without hover (keyboard, touch): Enter on the current section's rail item pins its panel open with focus inside, and Escape closes it, back on the rail item. */
export const PanelUndockedKeyboard: Story = {
  name: 'Panel undocked, keyboard',
  args: { defaultPanelOpen: false },
  play: async ({ canvas, userEvent }) => {
    const item = canvas.getByRole('button', { name: 'Home' });
    item.focus();
    await userEvent.keyboard('{Enter}');
    const panel = await canvas.findByRole('navigation', { name: 'Home' });
    await waitFor(() => expect(panel).toContainElement(document.activeElement as HTMLElement));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('navigation', { name: 'Home' })).toBeNull());
    await expect(item).toHaveFocus();
  },
};

/** The header's Search field where the page is at least `md` wide, else the rail's button, which is always there. */
const searchControl = (canvas: ReturnType<typeof within>) => {
  // The rail's button is there whether or not the header has its field.
  expect(canvas.getByRole('button', { name: 'Search' })).toBeVisible();
  return canvas.queryByRole('combobox', { name: 'Search' }) ?? canvas.getByRole('button', { name: 'Search' });
};

/** Search is always in the rail's foot above My Account, and in the header too where the page is at least `md` wide; both open one dialog that finds a page in any section. */
export const Search: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(searchControl(canvas));
    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Search Pages' }), 'me');
    await expect(within(dialog).getByRole('status')).toHaveTextContent('3 pages');
    await userEvent.click(within(dialog).getByRole('button', { name: /^Meters/ }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Search' })).toBeNull());
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Meters');
  },
};

/** Synthetic files at a few buildings, for the search's `onSearch`. */
const files = [
  { id: 'file-1', label: 'Harbor Point Lease Abstract.pdf', detail: 'Harbor Point · Files', icon: 'description' as const },
  { id: 'file-2', label: 'Lakeside Commons Meter Survey.xlsx', detail: 'Lakeside Commons · Files', icon: 'description' as const },
  { id: 'file-3', label: 'Ridgeline Plaza Boiler Service Report.pdf', detail: 'Ridgeline Plaza · Files', icon: 'description' as const },
];

/** `onSearch` adds the app's own results (files at any building, records) after the page matches, each saying where it is; the field reads "Search Pages and Files". */
export const SearchResults: Story = {
  name: 'Search results beyond pages',
  args: {
    onSearch: (term) => files.filter((file) => file.label.toLowerCase().includes(term)).map((file) => ({ ...file, onChoose: fn() })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(searchControl(canvas));
    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Search Pages and Files' }), 'meter');
    await expect(within(dialog).getByRole('status')).toHaveTextContent('1 page · 1 result');
    await expect(within(dialog).getByRole('button', { name: /Lakeside Commons Meter Survey/ })).toHaveTextContent('Lakeside Commons · Files');
    await userEvent.click(within(dialog).getByRole('button', { name: /Lakeside Commons Meter Survey/ }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Search' })).toBeNull());
  },
};

/** Synthetic records of a few kinds, for a search that groups its results. */
const records = [
  { id: 'meter-1', label: 'Main Electric Meter', detail: 'Harbor Point · Electricity', icon: 'speed' as const, group: 'Meters' },
  { id: 'meter-2', label: 'Domestic Water Meter', detail: 'Lakeside Commons · Water', icon: 'speed' as const, group: 'Meters' },
  { id: 'equipment-1', label: 'Rooftop Unit 3', detail: 'Ridgeline Plaza · HVAC', icon: 'build' as const, group: 'Equipment' },
];

/** Results with a `group` list under a heading per group, the page matches first under Pages; the count says results. */
export const SearchGroups: Story = {
  name: 'Search results in groups',
  args: {
    searchLabel: 'Search Pages and Records',
    onSearch: (term) => records.filter((record) => record.label.toLowerCase().includes(term)).map((record) => ({ ...record, onChoose: fn() })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(searchControl(canvas));
    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Search Pages and Records' }), 'me');
    await expect(within(dialog).getByRole('status')).toHaveTextContent('3 pages · 2 results');
    const headings = [...dialog.querySelectorAll('.MuiListSubheader-root')].map((heading) => heading.textContent);
    await expect(headings).toEqual(['Pages', 'Meters']);
  },
};

/** Sections and pages with an `href` are links: a plain click changes the page in the app without a reload, and a click with a modifier key or the middle button is the browser's, to open it in a new tab. */
export const LinkRows: Story = {
  name: 'Link rows',
  args: {
    sections: sections.map((item) =>
      item.panel
        ? { ...item, href: `#${item.id}`, panel: { ...item.panel, items: item.panel.items.map((page) => ({ ...page, href: `#${item.id}/${page.id}` })) } }
        : item,
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const row = canvas.getByRole('link', { name: /^Energy and ESG Summary/ });
    await expect(row).toHaveAttribute('href', '#workspace/energy-esg-summary');
    const before = window.location.hash;
    await userEvent.click(row);
    // The app changed the page; the browser didn't follow the link.
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Energy and ESG Summary');
    await expect(window.location.hash).toBe(before);
  },
};

/** The sections with Notifications as a popover: a tab per kind would go in it; here a placeholder list. */
const popoverSections: AppShellSection[] = sections.map((item) =>
  item.id === 'notifications'
    ? {
        id: item.id,
        label: item.label,
        icon: 'notifications',
        count: item.count,
        badge: item.badge,
        placement: item.placement,
        popover: (close) => (
          <Stack sx={{ p: 2, gap: 1 }}>
            <Typography variant="h5" component="h2">
              Notifications
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Placeholder for the notifications, with a tab per kind.
            </Typography>
            <Box>
              <Button onClick={close}>Mark All Read</Button>
            </Box>
          </Stack>
        ),
      }
    : item,
);

/** A section can be a popover (`popover`) rather than a place: hover opens it beside its rail item, a click pins it until Escape or a click outside, and the section never changes. On phones it is a level of the menu. */
export const SectionPopover: Story = {
  args: { sections: popoverSections },
  play: async ({ canvas, userEvent }) => {
    const bell = canvas.getByRole('button', { name: 'Notifications, 10 unread' });
    await expect(bell).toHaveAttribute('aria-haspopup', 'dialog');
    await userEvent.click(bell);
    const popover = await screen.findByRole('dialog', { name: 'Notifications' });
    await expect(bell).toHaveAttribute('aria-expanded', 'true');
    await expect(bell).not.toHaveAttribute('aria-current');
    await waitFor(() => expect(within(popover).getByRole('button', { name: 'Mark All Read' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull());
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Reporting Readiness');
  },
};

/** Home's filter button narrows its workspaces to one type; a dot on the button shows a filter is on. */
export const PanelFilter: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Filter by Type' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Reports' }));
    const panel = canvas.getByRole('navigation', { name: 'Home' });
    await expect(within(panel).getByRole('button', { name: /^Energy and ESG Summary/ })).toBeVisible();
    await expect(within(panel).queryByRole('button', { name: /^Reporting Readiness/ })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Filter by Type: Reports' })).toBeVisible();
  },
};

/** Home's panel: the type filter in words under New (`filter.inline`), each type's icon named (`iconLabel`), a workspace being generated (`busy`) and one pinned to the top (`pinned`). */
export const HomePanel: Story = {
  args: { sections: homeSections },
  play: async ({ canvas, userEvent }) => {
    const panel = canvas.getByRole('navigation', { name: 'Home' });
    await expect(within(panel).queryByRole('button', { name: /^Type/ })).toBeNull();
    await expect(within(panel).getByRole('progressbar', { name: 'Generating' })).toBeVisible();
    await expect(within(panel).getByRole('img', { name: 'Pinned' })).toBeVisible();
    await userEvent.hover(within(panel).getAllByRole('img', { name: 'Report' })[0]);
    await expect(await screen.findByRole('tooltip')).toHaveTextContent(/^Report$/);
    await userEvent.click(within(panel).getByRole('combobox', { name: 'Type' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Plans' }));
    // A named icon is part of its row's name: "Plan Decarbonization Plan".
    await expect(within(panel).getByRole('button', { name: /^Plan Decarbonization Plan/ })).toBeVisible();
    await expect(within(panel).queryByRole('button', { name: /Energy Overview/ })).toBeNull();
  },
};

/** `groups`: the list in labelled parts, as Home sorts workspaces by type. A label collapses its rows; its plus adds to the part, and an empty part keeps both. */
export const PanelGroups: Story = {
  args: { sections: groupedSections(fn()) },
  play: async ({ canvas, userEvent }) => {
    const panel = canvas.getByRole('navigation', { name: 'Home' });
    const reports = within(panel).getByRole('button', { name: 'Reports' });
    await expect(reports).toHaveAttribute('aria-expanded', 'true');
    await expect(within(panel).getByRole('button', { name: /^Annual Energy Statement/ })).toBeVisible();
    await userEvent.click(reports);
    await expect(reports).toHaveAttribute('aria-expanded', 'false');
    await expect(within(panel).queryByRole('button', { name: /^Annual Energy Statement/ })).toBeNull();
    // The other parts stay open, and the empty one keeps its label and its plus.
    await expect(within(panel).getByRole('button', { name: /^Carbon Watch/ })).toBeVisible();
    await expect(within(panel).getByRole('button', { name: 'Plans' })).toBeVisible();
    await expect(within(panel).getByRole('button', { name: 'New Plan' })).toBeInTheDocument();
  },
};

/** `dividers`: parts without a label, set apart by a line the panel's full width; `topItems` sit above them, and a labelled part may start closed. */
export const PanelDividers: Story = {
  args: {
    section: 'assets',
    sections: sections.map((section) =>
      section.id === 'assets' && section.panel
        ? {
            ...section,
            panel: {
              dividers: true,
              topItems: [{ id: 'insights', label: 'Insights', icon: 'lightbulb' }],
              items: [],
              groups: [
                { id: 'use', items: section.panel.items.slice(0, 2) },
                { id: 'space', items: section.panel.items.slice(2, 4) },
                { id: 'more', label: 'More', startCollapsed: true, items: section.panel.items.slice(4) },
              ],
            },
          }
        : section,
    ),
  },
  play: async ({ canvas, userEvent }) => {
    const panel = canvas.getByRole('navigation', { name: 'Portfolio' });
    await expect(panel.querySelectorAll('.MuiDivider-root')).toHaveLength(2);
    await expect(within(panel).getByRole('button', { name: /^Insights/ })).toBeVisible();
    const more = within(panel).getByRole('button', { name: 'More' });
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(more);
    await expect(within(panel).getByRole('button', { name: /^Files/ })).toBeVisible();
  },
};

/** `headerBelow`: a row under the header, the width of the page column, such as the chips of a filter on the scope. */
export const HeaderBelow: Story = {
  args: {
    headerBelow: (
      <Stack direction="row" sx={{ gap: 1, px: 2, pt: 1, alignItems: 'center' }}>
        <Typography variant="body2">2 of 5</Typography>
        <Chip label="Type: Office" onDelete={() => {}} />
      </Stack>
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 of 5')).toBeVisible();
  },
};

/** The header's Search field opens the same dialog as the rail's button, where the page is at least `md` wide. */
export const HeaderSearch: Story = {
  args: { defaultPanelOpen: false },
  play: async ({ canvas, userEvent }) => {
    // Too narrow a window leaves the rail's button alone.
    await userEvent.click(searchControl(canvas));
    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close Search' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Search' })).toBeNull());
  },
};

/** A row's actions, in a More Actions button at its end that shows on hover and focus (always on touch); Delete follows a divider, in the error color. */
export const RowActions: Story = {
  args: { sections: homeSections },
  play: async ({ canvas, userEvent }) => {
    const panel = canvas.getByRole('navigation', { name: 'Home' });
    const more = within(panel).getByRole('button', { name: 'More Actions for Quarterly Report' });
    await userEvent.click(more);
    const menu = await screen.findByRole('menu', { name: 'Actions for Quarterly Report' });
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    const items = within(menu).getAllByRole('menuitem');
    await expect(items).toHaveLength(3);
    await expect(items[0]).toHaveTextContent('Pin to Top');
    // Delete comes last, after a divider.
    await expect(items[2]).toHaveTextContent('Delete');
    await expect(items[2].previousElementSibling).toHaveRole('separator');
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Archive' }));
    await waitFor(() => expect(screen.queryByRole('menu', { name: 'Actions for Quarterly Report' })).toBeNull());
  },
};

/** At 900px with the panel and the assistant docked, the header has no room for the Search field, and the scope's button is its icon alone below 140px, named in its tooltip. Closing the assistant gives the name back. */
export const NarrowHeader: Story = {
  args: { asideOpen: true },
  decorators: [
    (Story) => (
      <Box sx={{ width: 900 }}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    const header = canvas.getByRole('banner');
    await expect(within(header).queryByRole('combobox', { name: 'Search' })).toBeNull();
    const scope = within(header).getByRole('button', { name: 'Portfolio All Properties. Change Scope' });
    await expect(scope).not.toHaveTextContent('All Properties');
    await userEvent.hover(scope);
    // Another segment's tooltip may still be fading out, so look for this one by its text.
    await waitFor(() => expect(screen.getAllByRole('tooltip').map((tooltip) => tooltip.textContent)).toContain('Portfolio All Properties'));
    await userEvent.unhover(scope);
    await waitFor(() => expect(screen.queryByRole('tooltip', { hidden: true })).toBeNull());
    await userEvent.click(canvas.getByRole('button', { name: 'Close Ask Enertiv' }));
    await waitFor(() => expect(within(header).getByRole('button', { name: 'Portfolio All Properties. Change Scope' })).toHaveTextContent('All Properties'));
  },
};

/** The panel resizes between 220px and 380px by dragging its edge, or with the arrow keys, Home and End once it's focused; the hover panel follows it, 8px narrower. */
export const PanelResize: Story = {
  play: async ({ canvas, userEvent }) => {
    const handle = canvas.getByRole('separator', { name: 'Resize Navigation' });
    handle.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect(handle).toHaveAttribute('aria-valuenow', '272');
    await userEvent.keyboard('{End}');
    await expect(handle).toHaveAttribute('aria-valuenow', '380');
    // Undocked, the hover panel follows the docked panel's width, less its 8px inset.
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse Navigation' }));
    await userEvent.hover(canvas.getByRole('button', { name: 'People' }));
    const floating = await canvas.findByRole('navigation', { name: 'People' });
    await expect(floating.getBoundingClientRect().width).toBe(372);
  },
};

/** A side column for the assistant, opened from the header, whose left edge resizes it (280px to 560px). It sits beside the page from `md`; on phones it opens as a bottom sheet. */
export const AssistantOpen: Story = {
  args: { asideOpen: true },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('complementary', { name: 'Ask Enertiv' })).toBeVisible();
    const edge = canvas.getByRole('separator', { name: 'Resize Ask Enertiv' });
    edge.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(edge).toHaveAttribute('aria-valuenow', '352');
    await userEvent.click(canvas.getByRole('button', { name: 'Close Ask Enertiv' }));
    await expect(canvas.queryByRole('complementary', { name: 'Ask Enertiv' })).toBeNull();
  },
};

/** Undocked, at `md` and up, the assistant floats at the bottom right; its header drags it, and a double-click puts it back in the corner. */
export const AssistantFloating: Story = {
  args: { asideOpen: true, asideDocked: false, onAsidePositionChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const aside = canvas.getByRole('complementary', { name: 'Ask Enertiv' });
    const title = within(aside).getByRole('heading', { name: 'Ask Enertiv' });
    const start = aside.getBoundingClientRect();
    fireEvent.pointerDown(title, { button: 0, clientX: start.left + 40, clientY: start.top + 20 });
    fireEvent.pointerMove(window, { clientX: start.left - 60, clientY: start.top });
    fireEvent.pointerUp(window);
    await waitFor(() => expect(args.onAsidePositionChange).toHaveBeenLastCalledWith({ right: 116, bottom: 36 }));
    await userEvent.dblClick(title);
    await expect(args.onAsidePositionChange).toHaveBeenLastCalledWith(null);
    await userEvent.click(within(aside).getByRole('button', { name: 'Dock Ask Enertiv' }));
    await expect(canvas.getByRole('separator', { name: 'Resize Ask Enertiv' })).toBeVisible();
  },
};

/** Floating, the assistant resizes from any edge or corner, at least 280 by 320 and 8px inside the window; an edge is a separator the arrow keys move (8px, 40px with Shift). Its size is its own (`defaultAsideFloatSize`), apart from the docked width. */
export const AssistantFloatingResize: Story = {
  name: 'Assistant floating, resized',
  args: { asideOpen: true, asideDocked: false, defaultAsideFloatSize: { width: 400, height: 480 }, onAsideFloatSizeChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const aside = canvas.getByRole('complementary', { name: 'Ask Enertiv' });
    await waitFor(() => expect(aside.getBoundingClientRect().width).toBe(400));
    const left = canvas.getByRole('separator', { name: 'Resize Ask Enertiv from the Left' });
    left.focus();
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    await expect(args.onAsideFloatSizeChange).toHaveBeenLastCalledWith({ width: 440, height: 480 });
    await waitFor(() => expect(aside.getBoundingClientRect().width).toBe(440));
    const top = canvas.getByRole('separator', { name: 'Resize Ask Enertiv from the Top' });
    top.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(args.onAsideFloatSizeChange).toHaveBeenLastCalledWith({ width: 440, height: 472 });
    // A double-click on the header puts its size and place back.
    await userEvent.dblClick(within(aside).getByRole('heading', { name: 'Ask Enertiv' }));
    await expect(args.onAsideFloatSizeChange).toHaveBeenLastCalledWith(null);
  },
};

/** `detail`: one object's record floats over the page inside the frame at the right, above the assistant, the page live beneath. */
export const RecordOpen: Story = {
  args: {
    asideOpen: true,
    detail: <RecordDrawer record={sampleRecord} onClose={fn()} onSave={fn()} />,
    detailLabel: sampleRecord.name,
  },
  play: async ({ canvas }) => {
    const record = canvas.getByRole('complementary', { name: 'Harbor Point' });
    await expect(record).toBeVisible();
    await expect(within(record).getByRole('tab', { name: 'Details' })).toHaveAttribute('aria-selected', 'true');
    // The page stays live beside it.
    await expect(canvas.getByRole('main')).toBeVisible();
  },
};

/** `detailOutlined`: an outline round the record, where its content doesn't show its edge over the page. */
export const RecordOutlined: Story = {
  args: {
    detail: <RecordDrawer record={sampleRecord} onClose={fn()} onSave={fn()} />,
    detailLabel: sampleRecord.name,
    detailOutlined: true,
  },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole('complementary', { name: 'Harbor Point' })).borderTopWidth).toBe('1px');
  },
};

/** Three cards across while the page, not the window, is at least `md` wide: what `useContentUp` answers for a page beside docked panels. */
function CardsByPageWidth() {
  const across = useContentUp('md');
  return (
    <Grid container spacing={1}>
      {['Energy Use', 'Energy Cost', 'Emissions'].map((title) => (
        <Grid key={title} size={across ? 4 : 12}>
          <Card variant="outlined">
            <CardHeader title={title} />
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

/** A page beside docked panels sizes its columns by the page's width: `useContentUp` reads `main`, so opening the assistant stacks these cards while the window stays the same. */
export const ColumnsByPageWidth: Story = {
  args: { children: <CardsByPageWidth /> },
  play: async ({ canvas, userEvent }) => {
    const first = canvas.getByText('Energy Use').closest<HTMLElement>('.MuiCard-root')!;
    const second = canvas.getByText('Energy Cost').closest<HTMLElement>('.MuiCard-root')!;
    const sameRow = () => first.getBoundingClientRect().top === second.getBoundingClientRect().top;
    const before = sameRow();
    await userEvent.click(canvas.getByRole('button', { name: 'Ask Enertiv' }));
    await waitFor(() => expect(sameRow()).toBe(false));
    await userEvent.click(canvas.getByRole('button', { name: 'Close Ask Enertiv' }));
    await waitFor(() => expect(sameRow()).toBe(before));
  },
};

/** A page with no scope and no page-wide actions leaves the header out with `hideHeader`; the page starts at the frame's top. */
export const NoHeader: Story = {
  args: { hideHeader: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation', { name: 'Scope' })).toBeNull();
    await expect(canvas.getByRole('heading', { level: 1 })).toBeVisible();
  },
};

/** A stand-in for Ask Enertiv full screen: a close button and a field, to show the cover takes focus and Escape. */
function CoverContent({ onClose }: { onClose: () => void }) {
  return (
    <Stack sx={{ height: 1, p: 3, gap: 2 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h5" component="h2">
          Ask Enertiv
        </Typography>
        <IconButton aria-label="Close Ask Enertiv" onClick={onClose}>
          <Icon name="close" />
        </IconButton>
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        Ask about energy use, cost or emissions across the portfolio.
      </Typography>
    </Stack>
  );
}

/**
 * `cover`: Ask Enertiv full screen over the page's header and content, beside the rail and the section's panel. The page
 * under it is inert, Search moves to the rail, and Escape inside it calls `onCoverClose`.
 */
export const Cover: Story = {
  args: { defaultPanelOpen: false, coverLabel: 'Ask Enertiv', onCoverClose: fn() },
  render: function Render(args) {
    const [open, setOpen] = useState(true);
    const close = () => {
      args.onCoverClose?.();
      setOpen(false);
    };
    return (
      <AppShell
        {...args}
        cover={open ? <CoverContent onClose={close} /> : undefined}
        onCoverClose={close}
        headerStart={<Typography variant="body2">Portfolio</Typography>}
      >
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" component="h1">
            Energy Overview
          </Typography>
        </Box>
      </AppShell>
    );
  },
  play: async ({ args, canvas, userEvent }) => {
    const cover = canvas.getByRole('region', { name: 'Ask Enertiv' });
    // The page under the cover is inert: it can't be focused or clicked.
    await expect(canvas.getByRole('heading', { level: 1 }).closest('[inert]')).not.toBeNull();
    await expect(canvas.queryByRole('combobox', { name: 'Search' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Search' })).toBeVisible();
    within(cover).getByRole('button', { name: 'Close Ask Enertiv' }).focus();
    await userEvent.keyboard('{Escape}');
    await expect(args.onCoverClose).toHaveBeenCalled();
    await waitFor(() => expect(canvas.queryByRole('region', { name: 'Ask Enertiv' })).toBeNull());
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Energy Overview');
  },
};

const phoneViewport = { viewport: { value: 'phone', isRotated: false } };

/** On a phone, the menu is one column that opens on the current section's pages; choosing a page closes it. The page scrolls the document under a sticky header. */
export const Phone: Story = {
  globals: phoneViewport,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Open Menu/ }));
    const menu = await screen.findByRole('navigation', { name: 'Menu' });
    await expect(within(menu).getByRole('heading', { name: 'Home' })).toBeVisible();
    await userEvent.click(within(menu).getByRole('button', { name: /^Emissions and Energy/ }));
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Menu' })).toBeNull());
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Emissions and Energy');
  },
};

/** On a phone, the record is a full-screen sheet over the page. */
export const PhoneRecord: Story = {
  globals: phoneViewport,
  args: {
    detail: <RecordDrawer record={sampleRecord} onClose={fn()} onSave={fn()} />,
    detailLabel: sampleRecord.name,
  },
  play: async ({ canvas }) => {
    const record = canvas.getByRole('complementary', { name: 'Harbor Point' });
    await expect(record).toBeVisible();
    await expect(record.getBoundingClientRect().width).toBe(window.innerWidth);
  },
};

/** All Sections, one level up: Notifications leads with its unread count, and sections hidden on phones (the upgrade pages) are left out. */
export const PhoneSections: Story = {
  globals: phoneViewport,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Open Menu, 10 unread' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /^Open Menu/ }));
    const menu = await screen.findByRole('navigation', { name: 'Menu' });
    await userEvent.click(within(menu).getByRole('button', { name: 'All Sections' }));
    const rows = within(menu).getAllByRole('listitem');
    await expect(rows[0]).toHaveTextContent('Notifications10 unread');
    await expect(within(menu).queryByText('Tenant Billing')).toBeNull();
    await userEvent.click(within(menu).getByRole('button', { name: 'Data Sources' }));
    await userEvent.click(within(menu).getByRole('button', { name: 'Meters' }));
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Menu' })).toBeNull());
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Meters');
  },
};

/** The scope sits in the header, one button between the menu and Ask Enertiv, so it stays in view as the page scrolls; it opens Properties Scope. */
export const PhoneScope: Story = {
  globals: phoneViewport,
  play: async ({ canvas, userEvent }) => {
    const header = canvas.getByRole('banner');
    await userEvent.click(within(header).getByRole('button', { name: 'Portfolio All Properties. Change Scope' }));
    const dialog = await screen.findByRole('dialog', { name: 'Properties Scope' });
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Group' }));
    await userEvent.click(await screen.findByRole('button', { name: /^East Region/ }));
    // Choosing a group keeps the dialog open.
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(within(header).getByRole('button', { name: 'Portfolio East Region. Change Scope' })).toBeVisible());
  },
};

/** On a phone, Search sits in the menu's header, beside Close, and opens the same search, filling the screen. The top bar keeps the menu button and the scope. */
export const PhoneSearch: Story = {
  globals: phoneViewport,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('button', { name: 'Search' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: /^Open Menu/ }));
    const menu = await screen.findByRole('navigation', { name: 'Menu' });
    await userEvent.click(within(menu).getByRole('button', { name: 'Search' }));
    const dialog = await screen.findByRole('dialog', { name: 'Search' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Search Pages' }), 'tenants');
    await userEvent.click(within(dialog).getByRole('button', { name: /^Tenants/ }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Search' })).toBeNull());
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Tenants');
  },
};

/** The browser's Back closes the open menu instead of leaving the page. */
export const PhoneBack: Story = {
  globals: phoneViewport,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Open Menu/ }));
    await screen.findByRole('navigation', { name: 'Menu' });
    window.history.back();
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Menu' })).toBeNull());
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Reporting Readiness');
  },
};

/** My Account is pinned at the foot of the menu, with the company; it opens My Account's pages and the appearance control. */
export const PhoneAccount: Story = {
  globals: phoneViewport,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Open Menu/ }));
    const menu = await screen.findByRole('navigation', { name: 'Menu' });
    await userEvent.click(within(menu).getByRole('button', { name: /My Account$/ }));
    await expect(within(menu).getByRole('heading', { name: 'My Account' })).toBeVisible();
    await expect(within(menu).getByRole('group', { name: 'Appearance' })).toBeVisible();
  },
};

/** The company button at the foot of the menu opens the companies to switch to; choosing one closes both menus. */
export const PhoneCompany: Story = {
  globals: phoneViewport,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Open Menu/ }));
    const menu = await screen.findByRole('navigation', { name: 'Menu' });
    await userEvent.click(within(menu).getByRole('button', { name: 'Switch Company: Ridgeline Logistics REIT' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /^Harbor Point Residential/ }));
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Menu' })).toBeNull());
    await expect(
      canvas.getByText('Placeholder for the Reporting Readiness page at Harbor Point Residential.'),
    ).toBeVisible();
  },
};

/** The rail's first button, the company's mark (its initials without one), opens the companies to switch to, each with its mark. */
export const CompanySwitch: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Switch Company: Ridgeline Logistics REIT' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /^Summit Office Partners/ }));
    await expect(canvas.getByRole('button', { name: 'Switch Company: Summit Office Partners' })).toBeVisible();
  },
};

/** A company's `logo` fills its tile edge to edge inside a `divider` border; with `logoDark`, the dark scheme shows that mark on black instead. */
export const CompanyLogo: Story = {
  args: {
    company: { ...companies[0], logo: sampleLogo('#1b2a41'), logoDark: sampleLogo('#e8eef6') },
    companies: [{ ...companies[0], logo: sampleLogo('#1b2a41'), logoDark: sampleLogo('#e8eef6') }, ...companies.slice(1)],
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Switch Company: Ridgeline Logistics REIT' });
    // Both marks are drawn; the scheme shows one.
    await expect(button.querySelectorAll('img')).toHaveLength(2);
  },
};

/** With `onAddCompany`, the company menu ends with an Add Company row; with one company, the menu lists just it. */
export const CompanyAdd: Story = {
  args: { companies: [companies[0]], onAddCompany: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Switch Company: Ridgeline Logistics REIT' }));
    await expect(await screen.findByRole('menuitemradio', { name: /^Ridgeline Logistics REIT/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Add Company' }));
    await expect(args.onAddCompany).toHaveBeenCalledOnce();
  },
};

/** The dark scheme. In the app the person switches it in My Account; here the toolbar's Scheme does too. */
export const Dark: Story = {
  globals: { scheme: 'dark' },
};
