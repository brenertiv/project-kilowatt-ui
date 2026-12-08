import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { useContentWidth } from 'src/components/contentWidth';
import { GroupsDialog, ScopePicker, type GroupEditing, type Scope, type ScopeFilter, type ScopeGroup, type ScopeProperty } from 'src/components/ScopePicker';
import { validateGroup } from 'src/components/groupEditing';
import { emptyFilter } from 'src/components/scopeFilterModel';
import highpoint1 from 'src/fixtures/images/highpoint-1.jpg';

/** The properties the user can access. */
const properties: ScopeProperty[] = [
  { id: 'highpoint-1', name: 'Highpoint 1', city: 'Denver, CO', address: '1600 Wynkoop Street', image: highpoint1 },
  { id: 'highpoint-2', name: 'Highpoint 2', city: 'Denver, CO', address: '1650 Wynkoop Street' },
  { id: 'mesa-commons', name: 'Mesa Commons', city: 'Phoenix, AZ', address: '40 East Washington Street' },
  { id: 'harbor-point', name: 'Harbor Point', city: 'Seattle, WA', address: '2001 Western Avenue' },
  { id: '120-broadway', name: '120 Broadway', city: 'New York, NY', address: '120 Broadway' },
  { id: '350-park', name: '350 Park Avenue', city: 'New York, NY', address: '350 Park Avenue' },
  { id: '55-water', name: '55 Water Street', city: 'New York, NY', address: '55 Water Street' },
  { id: 'lebanon-dc', name: 'Lebanon Distribution Center', city: 'Lebanon, TN', address: '1000 Darrell Waltrip Drive' },
];

/** Three groups, the East Region with two sub-groups; Harbor Point and 120 Broadway sit in two groups. */
const groups: ScopeGroup[] = [
  { id: 'west', name: 'West Region', propertyIds: ['highpoint-1', 'highpoint-2', 'mesa-commons', 'harbor-point'] },
  { id: 'east', name: 'East Region', propertyIds: ['120-broadway', '350-park', '55-water', 'lebanon-dc'] },
  { id: 'east-offices', name: 'East Offices', parentId: 'east', propertyIds: ['120-broadway', '350-park', '55-water'] },
  { id: 'east-industrial', name: 'East Industrial', parentId: 'east', propertyIds: ['lebanon-dc'] },
  { id: 'fund-2', name: 'Fund II', propertyIds: ['harbor-point', '120-broadway'] },
];

/** Made-up properties with what the filter narrows by. Pine Court has no floor area on record. */
const filterProperties: ScopeProperty[] = [
  { id: 'harbor-tower', name: 'Harbor Tower', city: 'Austin, TX', state: 'TX', type: 'Office', area: 120000, managementCompany: 'Crestline', image: highpoint1 },
  { id: 'elm-plaza', name: 'Elm Plaza', city: 'Austin, TX', state: 'TX', type: 'Office', area: 40000, managementCompany: 'Oakmont' },
  { id: 'dallas-yard', name: 'Dallas Yard', city: 'Dallas, TX', state: 'TX', type: 'Industrial', area: 300000, managementCompany: 'Crestline' },
  { id: 'lake-works', name: 'Lake Works', city: 'Columbus, OH', state: 'OH', type: 'Retail', area: 60000, managementCompany: 'Oakmont' },
  { id: 'pine-court', name: 'Pine Court', city: 'Denver, CO', state: 'CO', type: 'Industrial' },
  { id: 'bay-point', name: 'Bay Point', city: 'Miami, FL', state: 'FL', type: 'Retail', area: 50000, managementCompany: 'Crestline' },
];
const filterGroups: ScopeGroup[] = [
  { id: 'south', name: 'South Region', propertyIds: ['harbor-tower', 'elm-plaza', 'dallas-yard', 'bay-point'] },
  { id: 'north', name: 'North Region', propertyIds: ['lake-works', 'pine-court'] },
];

/** A user who can open two of Canal District's nine properties and all of Ridgeline's. Foundry Lofts was sold. */
const partProperties: ScopeProperty[] = [
  { id: 'quarry-hall', name: 'Quarry Hall', city: 'Portland, OR', address: '18 Slate Row' },
  { id: 'foundry-lofts', name: 'Foundry Lofts', city: 'Portland, OR', address: '402 Anvil Street', inactive: true },
  { id: 'ridgeline-one', name: 'Ridgeline One', city: 'Boise, ID', address: '77 Summit Road' },
];
const partGroups: ScopeGroup[] = [
  { id: 'canal', name: 'Canal District', propertyIds: ['quarry-hall', 'foundry-lofts'], total: 9 },
  { id: 'ridgeline', name: 'Ridgeline', propertyIds: ['ridgeline-one'] },
];

/** Measures its box as AppShell measures the header's start, so a story shows the picker in a header of that width whatever the window is. */
function InHeaderOf({ width, children }: { width: number; children: ReactNode }) {
  const { measure, provide } = useContentWidth<HTMLDivElement>();
  return (
    <Box ref={measure} sx={{ width, display: 'flex' }}>
      {provide(children)}
    </Box>
  );
}

/** Holds the scope and the filter in state, as an app would, with the filter's row under the header in AppShell's `headerBelow`. */
function FilterableScopePicker({ initialScope = { level: 'portfolio' }, initialFilter = emptyFilter, row = true }: { initialScope?: Scope; initialFilter?: ScopeFilter; row?: boolean }) {
  const [value, setValue] = useState<Scope>(initialScope);
  const [filter, setFilter] = useState(initialFilter);
  const [filterBar, setFilterBar] = useState<HTMLElement | null>(null);
  return (
    <>
      <Box sx={{ display: 'flex', pb: 1 }}>
        <ScopePicker
          groups={filterGroups}
          properties={filterProperties}
          value={value}
          onChange={setValue}
          filter={filter}
          onFilterChange={setFilter}
          {...(row && { filterBar })}
        />
      </Box>
      {row && <Box ref={setFilterBar} />}
    </>
  );
}

/** What Edit Groups needs, over the stories' groups held in state: saving and deleting change them, and nothing is sent anywhere. */
function useGroupEditing(initial: ScopeGroup[], allowed = true): [ScopeGroup[], GroupEditing] {
  const [list, setList] = useState(initial);
  const editing: GroupEditing = {
    allowed,
    reason: allowed ? undefined : 'Only Admins can change groups',
    validate: (draft) => validateGroup(draft, list),
    // West Region is shared with two people and a team; the others with no one.
    grants: (id) => (id === 'west' ? { people: 2, teams: 1 } : { people: 0, teams: 0 }),
    types: ['Fund', 'Region', 'Sub-portfolio', 'Group'],
    onSave: async (draft) => {
      const saved: ScopeGroup = { id: draft.id ?? `group-${list.length + 1}`, name: draft.name.trim(), propertyIds: draft.propertyIds, label: draft.label, parentId: draft.parentId };
      setList((current) => (draft.id ? current.map((g) => (g.id === draft.id ? saved : g)) : [...current, saved]));
    },
    onDelete: async (id) => setList((current) => current.filter((g) => g.id !== id && g.parentId !== id)),
  };
  return [list, editing];
}

/** Holds the scope and the groups in state, with Edit Groups on. */
function EditableScopePicker({ allowed = true }: { allowed?: boolean }) {
  const [value, setValue] = useState<Scope>({ level: 'portfolio' });
  const [list, editing] = useGroupEditing(groups.map((g) => ({ ...g, label: g.parentId ? 'Sub-portfolio' : g.id === 'fund-2' ? 'Fund' : 'Region' })), allowed);
  return (
    <Box sx={{ display: 'flex' }}>
      <ScopePicker groups={list} properties={properties} value={value} onChange={setValue} groupEditing={editing} />
    </Box>
  );
}

/** Opens Properties Scope from the scope button, once it has faded in. */
async function openScope(canvas: ReturnType<typeof within>, userEvent: { click: (element: Element) => Promise<void> }) {
  await userEvent.click(canvas.getByRole('button', { name: /Change Scope$/ }));
  const dialog = await screen.findByRole('dialog', { name: 'Properties Scope' });
  await waitFor(() => expect(dialog).toBeVisible());
  return dialog;
}

/**
 * Kilowatt's `ScopePicker`: the global scope as one button for AppShell's `headerStart`, and the Properties Scope
 * dialog it opens. Each story holds the scope in state, so choosing one updates the button.
 */
const meta = {
  title: 'Navigation/ScopePicker',
  component: ScopePicker,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['ButtonBase', 'Button', 'IconButton', 'Avatar', 'Alert', 'Dialog', 'TextField', 'List', 'ListItemButton', 'Chip', 'Tooltip', 'Autocomplete', 'Select', 'Table', 'Checkbox', 'Menu', 'MenuItem', 'Popover', 'Card', 'CardActionArea', 'ToggleButton', 'ToggleButtonGroup'] },
  args: { groups, properties, value: { level: 'portfolio' }, onChange: () => {} },
  render: function Render(args) {
    const [value, setValue] = useState<Scope>(args.value);
    return (
      <Box sx={{ display: 'flex' }}>
        <ScopePicker
          {...args}
          value={value}
          onChange={(scope) => {
            setValue(scope);
            args.onChange(scope);
          }}
        />
      </Box>
    );
  },
} satisfies Meta<typeof ScopePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The whole portfolio: “All Properties”. The button opens Properties Scope, on the search. */
export const Portfolio: Story = {
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await expect(within(dialog).getByRole('textbox', { name: 'Search by name, address or city' })).toHaveFocus();
  },
};

/** One group: its name over “Group”. */
export const Group: Story = {
  args: { value: { level: 'group', id: 'west' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Portfolio West Region. Change Scope' })).toHaveTextContent('West RegionGroup');
  },
};

/** One property: a back button to the portfolio it was chosen through, then its photo, name and address. */
export const Property: Story = {
  args: { value: { level: 'property', id: 'highpoint-1', groupId: 'west' }, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Back to West Region' }));
    await expect(args.onChange).toHaveBeenCalledWith({ level: 'group', id: 'west' });
    await expect(canvas.queryByRole('button', { name: /^Back to/ })).toBeNull();
  },
};

/** A property reached without a group (a deep link, a recent scope) goes back to All Properties, never a guessed group. */
export const PropertyWithoutGroup: Story = {
  name: 'Property without a group',
  args: { value: { level: 'property', id: 'harbor-point' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Back to all properties' })).toBeVisible();
  },
};

/** Choosing a group sets the scope and keeps the dialog open, so the criteria narrow within it. A group with sub-groups opens them in a second column. */
export const ChooseGroup: Story = {
  name: 'Choose a group',
  args: { onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('combobox', { name: /Group/ }));
    const list = await screen.findByRole('list', { name: 'Groups' });
    await userEvent.hover(within(list).getByRole('button', { name: /^East Region/ }));
    const subs = await screen.findByRole('list', { name: 'East Region' });
    await userEvent.click(within(subs).getByRole('button', { name: /^East Offices/ }));
    await expect(args.onChange).toHaveBeenCalledWith({ level: 'group', id: 'east-offices' });
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'View 3 Properties' })).toBeVisible());
  },
};

/** A row opens its property as the scope, through the group the scope is in, and closes the dialog. */
export const ChooseProperty: Story = {
  name: 'Choose a property',
  args: { value: { level: 'group', id: 'west' }, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('row', { name: /Highpoint 2/ }));
    await expect(args.onChange).toHaveBeenCalledWith({ level: 'property', id: 'highpoint-2', groupId: 'west' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  },
};

/** The properties as cards, each its 16:9 photo over its name, place and area; List goes back to the table. */
export const Cards: Story = {
  args: { groups: filterGroups, properties: filterProperties, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cards' }));
    const cards = within(dialog).getByRole('list', { name: '6 properties' });
    await expect(within(cards).getAllByRole('listitem')).toHaveLength(6);
    await userEvent.click(within(cards).getByRole('button', { name: /Harbor Tower/ }));
    await expect(args.onChange).toHaveBeenCalledWith({ level: 'property', id: 'harbor-tower' });
  },
};

/** Search by name, address or city, within the group the scope is in. */
export const Search: Story = {
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Search/ }), 'Highpoint');
    await expect(within(dialog).getByRole('status')).toHaveTextContent('Narrowed to 2 of 8 properties');
  },
};

/** No match in a group says so, and offers the whole portfolio when the property is there. */
export const FoundElsewhere: Story = {
  name: 'Found elsewhere',
  args: { value: { level: 'group', id: 'west' }, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Search/ }), 'Lebanon');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Search All Properties' }));
    await expect(args.onChange).toHaveBeenCalledWith({ level: 'portfolio' });
    await expect(await within(dialog).findByRole('row', { name: /Lebanon Distribution Center/ })).toBeInTheDocument();
  },
};

/** No match anywhere says so in words. */
export const NoResults: Story = {
  name: 'No results',
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Search/ }), 'Boston');
    await expect(within(dialog).getByText('No property matches “Boston”.')).toBeInTheDocument();
  },
};

/** Recent scopes, newest first: one click back to where the user just was. */
export const Recent: Story = {
  args: {
    value: { level: 'group', id: 'west' },
    recent: [{ level: 'property', id: 'harbor-point', groupId: 'fund-2' }, { level: 'group', id: 'east' }],
  },
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Harbor Point' })).toBeVisible());
  },
};

/** A single-property account: the property's name, with nothing to open and no portfolio wording. */
export const SingleProperty: Story = {
  name: 'Single property',
  args: { groups: [], properties: [properties[0]], value: { level: 'property', id: 'highpoint-1' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Highpoint 1')).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

/** The S key, pressed on its own outside a text field, opens Properties Scope; `shortcut` changes the key or turns it off. */
export const Shortcut: Story = {
  args: { value: { level: 'group', id: 'west' } },
  play: async ({ userEvent }) => {
    await userEvent.keyboard('s');
    const dialog = await screen.findByRole('dialog', { name: 'Properties Scope' });
    // Inside the dialog's search field the key types, and doesn't open a second dialog.
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Search by name, address or city' }), 's');
    await expect(screen.getAllByRole('dialog')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  },
};

/** A fixed scope, for a report or plan that keeps its own properties: one crumb with a lock, nothing to open, and why in its tooltip. */
export const Locked: Story = {
  args: { value: { level: 'group', id: 'west' }, locked: { type: 'Report scope', reason: 'This report keeps the properties it was written for.' } },
  play: async ({ canvas, userEvent }) => {
    const crumb = canvas.getByRole('group', { name: 'Report scope West Region, locked' });
    await expect(within(crumb).queryByRole('button')).toBeNull();
    await userEvent.tab();
    await expect(crumb).toHaveFocus();
    await expect(await screen.findByRole('tooltip')).toHaveTextContent('This report keeps the properties it was written for.');
  },
};

/** `locked.menu` gives the owner the fixed scope's actions: the locked crumb becomes a menu button, and its tooltip hides while the menu is open. */
export const LockedWithMenu: Story = {
  name: 'Locked with a menu',
  args: {
    value: { level: 'group', id: 'west' },
    locked: {
      type: 'Report scope',
      reason: 'This report keeps the properties it was written for.',
      menu: [
        { label: 'Edit Properties', onClick: fn() },
        { label: 'Edit Period', onClick: fn() },
      ],
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    const crumb = canvas.getByRole('button', { name: 'Report scope West Region, locked' });
    await expect(crumb).toHaveAttribute('aria-haspopup', 'menu');
    await userEvent.click(crumb);
    await expect(crumb).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit Properties' }));
    await expect(args.locked?.menu?.[0].onClick).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  },
};

/** `total` on a group the user can open only part of: its row in the Group list reads “2 of 9 properties”. The row still chooses the group, narrowed to their properties. */
export const PartlyAccessibleGroup: Story = {
  name: 'Partly accessible group',
  args: { groups: partGroups, properties: partProperties },
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('combobox', { name: /Group/ }));
    const list = await screen.findByRole('list', { name: 'Groups' });
    await expect(within(list).getByRole('button', { name: /^Canal District/ })).toHaveTextContent('2 of 9 properties');
    await expect(within(list).getByRole('button', { name: /^Ridgeline/ })).toHaveTextContent('1 property');
  },
};

/** `inactive` on a sold or inactive property: an outlined Inactive chip after its name. It is listed and chosen like any other, never greyed. */
export const InactiveProperty: Story = {
  name: 'Inactive property',
  args: { groups: partGroups, properties: partProperties, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    const row = within(dialog).getByRole('row', { name: /Foundry Lofts/ });
    await expect(row).toHaveTextContent('Inactive');
    await userEvent.click(row);
    await expect(args.onChange).toHaveBeenCalledWith({ level: 'property', id: 'foundry-lofts' });
  },
};

/** `trigger="button"` for a form that asks for properties: one outlined button across the form's width, as tall as the text field beside it. It opens the same dialog. */
export const FormButton: Story = {
  name: 'Form button',
  args: { trigger: 'button', value: { level: 'group', id: 'east' }, shortcut: false },
  render: function Render(args) {
    const [value, setValue] = useState<Scope>(args.value);
    return (
      <Stack sx={{ gap: 2, width: 360, maxWidth: '100%' }}>
        <ScopePicker {...args} value={value} onChange={setValue} />
        <TextField label="Report Name" defaultValue="Quarterly Energy Review" />
      </Stack>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Portfolio East Region. Change Scope' });
    await expect(button.getBoundingClientRect().height).toBe(canvas.getByRole('textbox', { name: 'Report Name' }).closest('.MuiInputBase-root')!.getBoundingClientRect().height);
    await userEvent.click(button);
    await expect(await screen.findByRole('dialog', { name: 'Properties Scope' })).toBeInTheDocument();
  },
};

/** The filter narrows the scope above a property: the criteria and picks keep some of its properties, and the footer's button counts them. */
export const Filter: Story = {
  render: () => <FilterableScopePicker />,
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Select Properties' }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Harbor Tower' }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Elm Plaza' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'View 2 Properties' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const scope = canvas.getByRole('button', { name: /Change Scope$/ });
    await waitFor(() => expect(scope).toHaveFocus());
    await expect(canvas.getByRole('region', { name: 'Property Filters' })).toHaveTextContent('2 of 6');
    // The button clips its focus ripple, but axe reads the whole circle as covering the row below it.
    scope.blur();
    await waitFor(() => expect(scope.querySelector('.MuiTouchRipple-child')).toBeNull());
  },
};

/** In select mode each row's checkbox is its control, named by the property; a click anywhere on the row ticks it too. */
export const SelectProperties: Story = {
  name: 'Select properties',
  render: () => <FilterableScopePicker />,
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Select Properties' }));
    const harbor = within(dialog).getByRole('checkbox', { name: 'Harbor Tower' });
    await userEvent.click(within(dialog).getByText('Elm Plaza'));
    await expect(within(dialog).getByRole('checkbox', { name: 'Elm Plaza' })).toBeChecked();
    harbor.focus();
    await userEvent.keyboard(' ');
    await expect(harbor).toBeChecked();
    await expect(within(dialog).getByRole('button', { name: 'View 2 Properties' })).toBeInTheDocument();
  },
};

/** `filterBar` puts an active filter in a row under the header: the count, one chip per kind (never per value), each removed alone, and Clear all. */
export const FilterRow: Story = {
  name: 'Filter row',
  render: () => <FilterableScopePicker initialFilter={{ ...emptyFilter, states: ['TX'], types: ['Office', 'Industrial'], managers: ['Crestline'] }} />,
  play: async ({ canvas, userEvent }) => {
    const row = await canvas.findByRole('region', { name: 'Property Filters' });
    await expect(row).toHaveTextContent('2 of 6');
    await userEvent.click(within(row).getByLabelText('Remove Management: Crestline'));
    await expect(row).toHaveTextContent('3 of 6');
    await userEvent.click(within(row).getByRole('button', { name: 'Clear all' }));
    await waitFor(() => expect(canvas.queryByRole('region', { name: 'Property Filters' })).toBeNull());
  },
};

/** Without `filterBar`, the filter is one chip after the button; its name counts what it keeps, and its delete clears it. */
export const FilterChip: Story = {
  name: 'Filter chip',
  render: () => <FilterableScopePicker row={false} initialFilter={{ ...emptyFilter, types: ['Office'] }} />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Filtered to Office, 2 of 6 properties. Edit Filters' })).toBeVisible();
    await userEvent.click(canvas.getByLabelText('Clear Filters'));
    await waitFor(() => expect(canvas.queryByText(/2 of 6/)).toBeNull());
  },
};

/** On phones the button fills the header; the dialog fills the screen under the current scope and a row that goes up a level. */
export const Phone: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  args: { value: { level: 'property', id: 'highpoint-1', groupId: 'west' }, onChange: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    const current = within(dialog).getByRole('list', { name: 'Current Scope' });
    await waitFor(() => expect(within(current).getByText('Property in West Region')).toBeVisible());
    await userEvent.click(within(current).getByRole('button', { name: 'Back to West Region' }));
    await expect(args.onChange).toHaveBeenCalledWith({ level: 'group', id: 'west' });
  },
};

/** On phones the filter's chips scroll sideways in their row. */
export const PhoneFilterRow: Story = {
  name: 'Phone filter row',
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: () => <FilterableScopePicker initialFilter={{ ...emptyFilter, states: ['TX'], types: ['Office', 'Industrial'], managers: ['Crestline'] }} />,
};

/** A narrow header: the name truncates with an ellipsis, and its tooltip shows it in full. */
export const NarrowHeader: Story = {
  args: { value: { level: 'property', id: 'lebanon-dc', groupId: 'east' } },
  render: function Render(args) {
    const [value, setValue] = useState<Scope>(args.value);
    return (
      <InHeaderOf width={240}>
        <ScopePicker {...args} value={value} onChange={setValue} />
      </InHeaderOf>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const name = canvas.getByText('Lebanon Distribution Center');
    await waitFor(() => expect(name.scrollWidth).toBeGreaterThan(name.clientWidth));
    await userEvent.hover(canvas.getByRole('button', { name: 'Property Lebanon Distribution Center, in East Region. Change Scope' }));
    // Another segment's tooltip may still be fading out, so look for this one by its text.
    await waitFor(() => expect(screen.getAllByRole('tooltip').map((tooltip) => tooltip.textContent)).toContain('Property Lebanon Distribution Center'));
  },
};

/** Below 140px the button is the level's icon alone, its name in its tooltip. */
export const IconOnly: Story = {
  name: 'Icon only',
  render: function Render(args) {
    const [value, setValue] = useState<Scope>(args.value);
    return (
      <InHeaderOf width={120}>
        <ScopePicker {...args} value={value} onChange={setValue} />
      </InHeaderOf>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Portfolio All Properties. Change Scope' });
    await expect(button).not.toHaveTextContent('All Properties');
    await userEvent.hover(button);
    // Another segment's tooltip may still be fading out, so look for this one by its text.
    await waitFor(() => expect(screen.getAllByRole('tooltip').map((tooltip) => tooltip.textContent)).toContain('Portfolio All Properties'));
  },
};

/** An Admin's Edit Groups: the list of groups with Edit and Delete, New Group first; the form checks the name and the properties before it saves. */
export const EditGroups: Story = {
  name: 'Edit groups',
  render: () => <EditableScopePicker />,
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Edit Groups' }));
    await expect(within(dialog).getByRole('heading', { name: 'Edit Groups' })).toBeVisible();
    await userEvent.click(within(dialog).getByRole('button', { name: 'New Group' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Name' }), 'west region');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create Group' }));
    await expect(within(dialog).getByText('A group with this name already exists')).toBeVisible();
    await expect(within(dialog).getByRole('alert')).toHaveTextContent('Choose at least one property');
    const name = within(dialog).getByRole('textbox', { name: 'Name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Desert Group');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Mesa Commons' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create Group' }));
    // Saving goes back to the list, with the new group in it.
    await expect(await within(dialog).findByText('Desert Group')).toBeVisible();
  },
};

/** For other roles Edit Groups is disabled, and its tooltip says why. */
export const EditGroupsNotAllowed: Story = {
  name: 'Edit groups not allowed',
  render: () => <EditableScopePicker allowed={false} />,
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await expect(within(dialog).getByRole('button', { name: 'Edit Groups' })).toBeDisabled();
  },
};

/** Deleting asks first, and says whose access stays: the properties stay in the portfolio, and the people and teams granted the group keep them. */
export const DeleteGroup: Story = {
  name: 'Delete group',
  render: () => <EditableScopePicker />,
  play: async ({ canvas, userEvent }) => {
    const dialog = await openScope(canvas, userEvent);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Edit Groups' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete West Region' }));
    const confirm = await screen.findByRole('dialog', { name: 'Delete West Region?' });
    await expect(confirm).toHaveTextContent('Its 4 properties stay in the portfolio. 2 people and 1 team keep access to them.');
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete Group' }));
    await waitFor(() => expect(within(dialog).queryByText('West Region')).toBeNull());
  },
};

/** `GroupsDialog`: Edit Groups on its own, outside the scope dialog, here opened straight on a new group's form, as an invite would. */
export const GroupsDialogNew: Story = {
  name: 'Groups dialog',
  render: function Render() {
    const [list, editing] = useGroupEditing(groups);
    const [open, setOpen] = useState(true);
    return <>{open && <GroupsDialog groups={list} properties={properties} editing={editing} start="new" onClose={() => setOpen(false)} />}</>;
  },
  play: async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', { name: 'New Group' });
    await expect(within(dialog).getByRole('combobox', { name: 'Group Type' })).toHaveValue('Group');
    // The dialog fades in.
    await waitFor(() => expect(within(dialog).getByRole('combobox', { name: 'Parent Group' })).toBeVisible());
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Name' }), 'Desert Group');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Mesa Commons' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create Group' }));
    // Opened on a new group's form, saving closes the dialog.
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'New Group' })).toBeNull());
  },
};

/** While a property page's title shows the property's photo, the scope button leaves its own out (`hidePropertyPhoto`), and fades it back in as the header pins. */
export const HidePropertyPhoto: Story = {
  name: 'Property photo by the title',
  args: { value: { level: 'property', id: 'highpoint-1', groupId: 'west' }, hidePropertyPhoto: true },
};
