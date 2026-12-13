import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import highpoint1 from 'src/fixtures/images/highpoint-1.jpg';
import { RecordDrawer, type HoursException, type RecordAreaRow, type RecordChange, type RecordDrawerProps, type RecordDrawerRecord, type RecordGroup, type WeeklyHours } from 'src/components/RecordDrawer';
import { sampleRecord } from 'src/fixtures/records';

/** Applies a group's changes to the record, as the app would after saving, with the new provenance. */
function applied(record: RecordDrawerRecord, group: RecordGroup, changes: RecordChange[]): RecordDrawerRecord {
  return {
    ...record,
    groups: record.groups.map((g) =>
      g.id !== group.id
        ? g
        : {
            ...g,
            fields: g.fields.map((field) => {
              const change = changes.find(({ fieldId }) => fieldId === field.id);
              if (!change) return field;
              const option = field.input?.kind === 'select' ? field.input.options.find((o) => o.value === change.value) : undefined;
              const unit = field.input?.kind === 'number' && field.input.unit ? ` ${field.input.unit}` : '';
              const display = option?.label ?? (typeof change.value === 'number' ? `${change.value.toLocaleString('en-US')}${unit}` : typeof change.value === 'string' ? change.value : (field.display ?? '—'));
              return { ...field, value: change.value, display, provenance: 'Changed by you, just now' };
            }),
          },
    ),
  };
}

/** Stands in for opening another record or a page; the Field links story's play function checks it. */
const follow = fn();

/** A synthetic area's record: values that link to other records and a page, and the property's photos under a value. */
const spaceRecord: RecordDrawerRecord = {
  id: 'area-1201',
  name: 'Suite 1201',
  kind: 'Area',
  groups: [
    {
      id: 'details',
      label: 'Area details',
      editable: false,
      fields: [
        { id: 'property', label: 'Property', value: 'Harbor Point', display: 'Harbor Point', provenance: 'Recorded at setup, Feb 3, 2025', link: { label: 'Harbor Point', onOpen: () => follow('prop-harbor-point') }, media: [{ src: highpoint1, alt: 'Harbor Point from the street' }] },
        { id: 'tenant', label: 'Tenant', value: 'Northwind Logistics', display: 'Northwind Logistics', provenance: 'From the lease, Jan 1, 2026', links: [{ label: 'Northwind Logistics', onOpen: () => follow('tenant-northwind') }] },
        { id: 'meters', label: 'Meters', value: ['m-1', 'm-2'], display: '2 meters', provenance: 'From the metering plan', links: [{ label: 'Electricity · Suite 1201', onOpen: () => follow('meter-m-1') }, { label: 'Water · Suite 1201', onOpen: () => follow('meter-m-2') }] },
      ],
    },
  ],
  activity: [],
};

const exceptions: HoursException[] = [{ date: '2026-11-26', name: 'Thanksgiving', hours: null }];

/** A synthetic property's occupied hours: the standing week as text, and its one-off exceptions, editable. */
const hoursRecord: RecordDrawerRecord = {
  id: 'prop-harbor-point',
  name: 'Harbor Point',
  kind: 'Property',
  groups: [
    {
      id: 'hours',
      label: 'Occupied hours',
      editable: true,
      fields: [
        { id: 'weekly', label: 'Weekly hours', value: 'Mon–Thu 8:00–18:00, Fri 8:00–17:00, closed weekends', display: 'Mon–Thu 8:00–18:00, Fri 8:00–17:00, closed weekends', provenance: 'Recorded at setup, Feb 3, 2025' },
        { id: 'exceptions', label: 'Exceptions', value: exceptions, display: '1 exception: Thanksgiving, closed', provenance: 'Changed by Avery Lin, Oct 2, 2025, 3:14 PM', input: { kind: 'exceptions' } },
      ],
    },
  ],
  activity: [],
};

const week: WeeklyHours = {
  mon: { open: '07:30', close: '18:30' },
  tue: { open: '07:30', close: '18:30' },
  wed: { open: '07:30', close: '18:30' },
  thu: { open: '07:30', close: '18:30' },
  fri: { open: '07:30', close: '16:00' },
  sat: null,
  sun: null,
};

/** A synthetic property whose standing week is editable: the value is `WeeklyHours`, the display the app's own text. */
const weekRecord: RecordDrawerRecord = {
  id: 'prop-alder-court',
  name: 'Alder Court',
  kind: 'Property',
  groups: [
    {
      id: 'hours',
      label: 'Occupied hours',
      editable: true,
      fields: [{ id: 'weekly', label: 'Weekly hours', value: week, display: 'Mon–Thu 7:30–18:30, Fri 7:30–16:00, closed weekends', provenance: 'Recorded at setup, Apr 14, 2025', input: { kind: 'hours' } }],
    },
  ],
  activity: [],
};

/** A synthetic property's size, whose floor area warns once it's changed to less than its units add up to. */
const sizeRecord: RecordDrawerRecord = {
  id: 'prop-alder-court',
  name: 'Alder Court',
  kind: 'Property',
  groups: [
    {
      id: 'size',
      label: 'Size',
      editable: true,
      fields: [
        {
          id: 'area',
          label: 'Gross floor area',
          value: 96000,
          display: '96,000 sq ft',
          provenance: 'Recorded at setup, Apr 14, 2025',
          input: { kind: 'number', unit: 'sq ft', min: 0 },
          warning: (value) => (typeof value === 'number' && value < 82000 ? 'Less than the 82,000 sq ft its units add up to.' : undefined),
        },
      ],
    },
  ],
  activity: [],
};

/** A synthetic area's record whose meters are mapped from it: the chosen ones to unmap, a search over the property's others to map. */
const linksRecord: RecordDrawerRecord = {
  id: 'area-mech-b1',
  name: 'Mechanical Room B1',
  kind: 'Area',
  groups: [
    {
      id: 'meters',
      label: 'Meters',
      editable: true,
      fields: [
        {
          id: 'meters',
          label: 'Meters located here',
          value: ['m-main'],
          display: 'Electricity · Main',
          provenance: 'Changed by Avery Lin, Oct 2, 2025, 3:14 PM',
          input: {
            kind: 'links',
            options: [
              { value: 'm-main', label: 'Electricity · Main', detail: 'Mechanical Room B1' },
              { value: 'm-gas', label: 'Gas · Boiler Plant', detail: 'Roof' },
              { value: 'm-water', label: 'Water · Domestic', detail: 'Not mapped' },
            ],
            add: 'Map',
            remove: 'Unmap',
            search: 'Search Meters',
            empty: 'No meters mapped here.',
          },
        },
      ],
    },
  ],
  activity: [],
};

const areaRows: RecordAreaRow[] = [
  { id: 'a-1201', name: 'Suite 1201', floor: 'Floor 12', type: 'suite', area: 9400 },
  { id: 'a-1202', name: 'Suite 1202', floor: 'Floor 12', type: 'suite', area: 6100 },
  { id: 'a-b1', name: 'Mechanical Room B1', floor: 'Basement', type: 'mechanical', area: 1800 },
];

/** Stands in for the areas' own store, which saves the Areas group; the Areas story's play function checks it. */
const saveAreas = fn();

/** A synthetic property whose areas are records of their own, so its Areas group saves itself. */
const areasRecord: RecordDrawerRecord = {
  id: 'prop-harbor-point',
  name: 'Harbor Point',
  kind: 'Property',
  groups: [
    {
      id: 'areas',
      label: 'Areas',
      editable: true,
      save: saveAreas,
      fields: [
        {
          id: 'areas',
          label: 'Areas',
          value: areaRows,
          display: '3 areas on 2 floors',
          provenance: 'Recorded at setup, Feb 3, 2025',
          input: {
            kind: 'areas',
            types: [
              { value: 'suite', label: 'Suite', group: 'Tenant Space' },
              { value: 'office', label: 'Office', group: 'Tenant Space' },
              { value: 'lobby', label: 'Lobby', group: 'Common Area' },
              { value: 'mechanical', label: 'Mechanical Room', group: 'Base Building' },
              { value: 'storage', label: 'Storage', group: 'Base Building' },
            ],
            locked: { 'a-1201': 'Northwind Logistics leases it' },
          },
        },
      ],
    },
  ],
  activity: [],
};

/** The drawer as an app holds it: the record in state, updated on Save, with a snackbar saying what was saved. */
function Stateful(props: RecordDrawerProps) {
  const [record, setRecord] = useState(props.record);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <>
      <RecordDrawer
        {...props}
        record={record}
        onSave={(group, changes) => {
          props.onSave(group, changes);
          setRecord(applied(record, group, changes));
          setMessage(changes.length ? 'Saved. The new values show on every page that uses them.' : 'Nothing changed.');
        }}
      />
      <Snackbar open={Boolean(message)} message={message} autoHideDuration={4000} onClose={() => setMessage(null)} />
    </>
  );
}

/**
 * Kilowatt's `RecordDrawer`: one object as a record, its groups of fields with their provenance, edited one group at a
 * time. Each story shows it in a floating `Paper`, the size `AppShell`'s `detail` gives it.
 */
const meta = {
  title: 'Navigation/Record drawer',
  component: RecordDrawer,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Avatar', 'Chip', 'IconButton', 'Tooltip', 'Tabs', 'Tab', 'Accordion', 'Table', 'TextField', 'Dialog', 'Link', 'Switch', 'Alert', 'List'] },
  decorators: [
    (Story) => (
      <Paper component="aside" elevation={2} aria-label="Harbor Point" sx={{ display: 'flex', width: 440, height: 640, borderRadius: 1, overflow: 'hidden' }}>
        <Story />
      </Paper>
    ),
  ],
  args: { record: sampleRecord, onClose: fn(), onSave: fn() },
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof RecordDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The record: each group's fields with where each value came from, and an Edit per group. Focus starts on the name. */
export const Fields: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Harbor Point' })).toHaveFocus());
    await expect(canvas.getAllByText('Surveyed Mar 4, 2025')).toHaveLength(2);
    await expect(canvas.getByRole('button', { name: 'Edit Billing' })).toBeDisabled();
  },
};

/** Edit turns only that group into a form; Save sends the changed fields and the value shows its new provenance. */
export const EditAGroup: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Building details' }));
    const name = canvas.getByRole('textbox', { name: 'Name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Harbor Point Tower');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'details' }), [{ fieldId: 'name', value: 'Harbor Point Tower' }]);
    await expect(canvas.getByText('Harbor Point Tower')).toBeVisible();
    await expect(canvas.getByText('Changed by you, just now')).toBeVisible();
  },
};

/** `editWarning`: a surveyed group asks before its form opens, since the edit replaces what the survey recorded. */
export const EditWarning: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Size' }));
    const dialog = await screen.findByRole('dialog', { name: 'Overwrite the surveyed value?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Overwrite' }));
    await expect(await canvas.findByRole('spinbutton', { name: 'Gross floor area' })).toBeVisible();
  },
};

/** Closing with unsaved changes asks first: Keep Editing returns to the form, Discard closes. */
export const UnsavedChanges: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Building details' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), ' East');
    await userEvent.click(canvas.getByRole('button', { name: 'Close Record' }));
    const dialog = await screen.findByRole('dialog', { name: 'Discard unsaved changes?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Discard' }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** `onConfirm`: a value marked `confirm` shows Confirm and Correct on its row, for the person to verify it. */
export const ConfirmAValue: Story = {
  args: { onConfirm: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));
    await expect(args.onConfirm).toHaveBeenCalledWith(expect.objectContaining({ id: 'built' }));
  },
};

/** `notice` and `action`: a note over the groups, and an outlined button beside Close to the object's own page. */
export const WithNoticeAndAction: Story = {
  args: {
    notice: <Alert severity="info">Edits here are a demo: they last for this session.</Alert>,
    action: { label: 'View Property', onClick: fn() },
  },
};

/** `mainAction`: the object's main action as an outlined button above the groups, when the header's `action` is the way through to its page. */
export const WithMainAction: Story = {
  name: 'With a main action',
  args: {
    action: { label: 'Open Page', onClick: fn() },
    mainAction: { label: 'Open PDF', onClick: fn() },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open PDF' }));
    await expect(args.mainAction?.onClick).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole('button', { name: 'Open Page' }));
    await expect(args.action?.onClick).toHaveBeenCalledOnce();
  },
};

/** A field's `link` makes its value a link, and `links` list the objects it names under it, each opening another record in the drawer or a page; `media` shows the property's photos under its value. */
export const FieldLinks: Story = {
  name: 'Field links and images',
  args: { record: spaceRecord },
  play: async ({ canvas, userEvent }) => {
    follow.mockClear();
    await expect(canvas.getByRole('img', { name: 'Harbor Point from the street' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Water · Suite 1201' }));
    await expect(follow).toHaveBeenCalledWith('meter-m-2');
    await userEvent.click(canvas.getByRole('button', { name: 'Harbor Point' }));
    await expect(follow).toHaveBeenCalledWith('prop-harbor-point');
  },
};

/** A weekly-hours group's exceptions: rows of a date, a reason and the hours that day or closed, with Add Exception and a Remove on each. */
export const HoursExceptions: Story = {
  name: 'Hours and exceptions',
  args: { record: hoursRecord },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Occupied hours' }));
    await expect(canvas.getByRole('switch', { name: 'Open on 2026-11-26' })).not.toBeChecked();
    await expect(canvas.getByRole('textbox', { name: 'Reason' })).toHaveValue('Thanksgiving');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Exception' }));
    await expect(canvas.getAllByRole('textbox', { name: 'Reason' })).toHaveLength(2);
    await userEvent.type(canvas.getAllByRole('textbox', { name: 'Reason' })[1], 'Inventory day');
    await userEvent.click(canvas.getByRole('button', { name: 'Remove the exception on 2026-11-26' }));
    await expect(canvas.getAllByRole('textbox', { name: 'Reason' })).toHaveLength(1);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'hours' }), [expect.objectContaining({ fieldId: 'exceptions', value: [expect.objectContaining({ name: 'Inventory day', hours: null })] })]);
  },
};

/** The standing week (`input: { kind: 'hours' }`): a row per day, each a switch for open or closed with its opening and closing times. */
export const WeeklyHoursInput: Story = {
  name: 'Weekly hours',
  args: { record: weekRecord },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Occupied hours' }));
    await expect(canvas.getByRole('switch', { name: 'Monday open' })).toBeChecked();
    const saturday = canvas.getByRole('switch', { name: 'Saturday open' });
    await expect(saturday).not.toBeChecked();
    await userEvent.click(saturday);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'hours' }), [expect.objectContaining({ fieldId: 'weekly', value: expect.objectContaining({ sat: { open: '08:00', close: '18:00' }, sun: null }) })]);
  },
};

/** A field's `warning`: once the field changes, a warning under its input says what the change will do, such as a floor area under what its units add up to. It doesn't stop the save. */
export const FieldWarning: Story = {
  name: 'Field warning',
  args: { record: sizeRecord },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Size' }));
    await expect(canvas.queryByRole('status')).toBeNull();
    const area = canvas.getByRole('spinbutton', { name: 'Gross floor area' });
    await userEvent.clear(area);
    await userEvent.type(area, '78000');
    await expect(canvas.getByRole('status')).toHaveTextContent('Less than the 82,000 sq ft its units add up to.');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'size' }), [{ fieldId: 'area', value: 78000 }]);
  },
};

/** Linked records (`input: { kind: 'links' }`): the meters mapped to an area, each with Unmap, then a search over the rest, each with Map. Nothing is saved until the group is. */
export const LinksInput: Story = {
  name: 'Linked records',
  args: { record: linksRecord },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Meters' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Unmap Electricity · Main' }));
    await expect(canvas.getByText('No meters mapped here.')).toBeVisible();
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search Meters' }), 'gas');
    await expect(canvas.queryByRole('button', { name: 'Map Water · Domestic' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Map Gas · Boiler Plant' }));
    await expect(within(canvas.getByRole('list', { name: 'Meters located here' })).getByText('Gas · Boiler Plant')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'meters' }), [{ fieldId: 'meters', value: ['m-gas'] }]);
  },
};

/**
 * A property's areas (`input: { kind: 'areas' }`), floor by floor: Name, Type and Sq Ft, and a remove button, disabled
 * with its reason on a locked row. Add an Area adds a row that also takes its floor. The areas are records of their
 * own, so the group's `save` saves them, in place of `onSave`.
 */
export const AreasInput: Story = {
  name: 'Areas, saved by the group',
  args: { record: areasRecord },
  play: async ({ args, canvas, userEvent }) => {
    saveAreas.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Areas' }));
    await expect(canvas.getByRole('heading', { level: 4, name: 'Floor 12' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Remove Suite 1201' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Suite 1202' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Add an Area' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name of the new area' }), 'Bike Room');
    await userEvent.click(canvas.getAllByRole('combobox', { name: /Type/ }).at(-1)!);
    await userEvent.click(await screen.findByRole('option', { name: 'Storage' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(saveAreas).toHaveBeenCalledWith([
      { fieldId: 'areas', value: [areaRows[0], areaRows[2], { name: 'Bike Room', floor: '', floorNumber: 1, type: 'storage', area: null }] },
    ]);
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** `record.accordions`: the first group shows as it is, and every other group is a closed accordion; a group being edited stays open. */
export const Accordions: Story = {
  args: { record: { ...sampleRecord, accordions: true } },
  play: async ({ args, canvas, userEvent }) => {
    const [first, second, third] = args.record.groups;
    await expect(canvas.getByRole('region', { name: first.label })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: first.label })).toBeNull();
    const closed = canvas.getByRole('button', { name: second.label });
    await expect(closed).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.getByRole('button', { name: third.label })).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(closed);
    await expect(closed).toHaveAttribute('aria-expanded', 'true');
  },
};

/**
 * The header every drawer shares: Previous and Next through the list it was opened from, the way to the object's page
 * and Close; what needs attention; the kind and the object's qualities as chips above its name, three then "+n"; its
 * photo; and where it is, each name a link.
 */
export const Header: Story = {
  args: {
    record: { ...sampleRecord, name: 'Harbor Point' },
    chips: [{ label: 'Office' }, { label: 'Owned' }, { label: 'Benchmarked' }, { label: 'Monitored' }],
    image: { src: highpoint1, alt: 'Harbor Point from the street' },
    orientation: { scope: { label: 'Northeast Offices', level: 'group' }, count: '1 of 12 Properties' },
    warnings: <Alert severity="warning">2 open alerts on this property.</Alert>,
    action: { label: 'View Property', onClick: fn() },
    onPrevious: fn(),
    onNext: fn(),
    stepNoun: 'Property',
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText('2 open alerts on this property.')).toBeVisible();
    await expect(canvas.getByRole('img', { name: '2 more: Benchmarked, Monitored' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Next Property' }));
    await expect(args.onNext).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole('button', { name: 'View Property' }));
    await expect(args.action?.onClick).toHaveBeenCalledOnce();
    await expect(canvas.getByRole('tab', { name: /^Activity/ })).toBeVisible();
  },
};

/** Opened from inside another drawer: Back, named for what it returns to, in place of Previous and Next; an equipment record shows its kind's icon and the property and object it is on. */
export const Back: Story = {
  args: {
    record: { ...sampleRecord, name: 'Rooftop Unit 3', kind: 'Equipment' },
    icon: 'build',
    orientation: { property: { label: 'Harbor Point', onOpen: fn() }, object: { label: 'Mechanical Room B1', onOpen: fn() } },
    onBack: fn(),
    backLabel: 'Harbor Point',
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.queryByRole('button', { name: /^Next/ })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Back to Harbor Point' }));
    await expect(args.onBack).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole('button', { name: 'Mechanical Room B1' }));
    await expect(args.orientation && 'object' in args.orientation && args.orientation.object?.onOpen).toHaveBeenCalledOnce();
  },
};

/** The Activity tab: the record's history, newest first. */
export const Activity: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name: /^Activity/ }));
    await expect(canvas.getByText('Changed Floors from 11 to 12.')).toBeVisible();
  },
};
