import { useState } from 'react';
import Box from '@mui/material/Box';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, within } from 'storybook/test';
import { ChecklistFilter, RadioListFilter, SegmentFilter, TogglesFilter } from 'src/components/FilterControls';
import { FilterBar } from 'src/components/FilterBar';
import { listItem, menuItem, toggleItem } from 'src/components/filterItems';
import type { FilterGroup, FilterOption } from 'src/components/filterModel';

const types: FilterOption[] = [
  { value: 'office', label: 'Office', count: 9 },
  { value: 'industrial', label: 'Industrial', count: 5 },
  { value: 'retail', label: 'Retail', count: 2 },
  { value: 'hotel', label: 'Hotel', count: 0 },
];
const cities: FilterOption[] = ['Austin', 'Boise', 'Columbus', 'Dallas', 'Denver', 'Miami', 'Phoenix', 'Portland', 'Seattle'].map((label, index) => ({ value: label, label, count: 12 - index }));
const methods: FilterOption[] = [
  { value: 'meters', label: 'Smart Meters', icon: 'speed', count: 14 },
  { value: 'reads', label: 'Mobile Reads', icon: 'person', count: 6 },
  { value: 'bills', label: 'Utility Bills', icon: 'receipt_long', count: 11 },
];
const methodGroups: FilterGroup[] = [{ id: 'metered', label: 'Metered', values: ['meters', 'reads'] }];

/** Holds a checklist's choices in state, as a page would. */
function Checklist({ label, options, allLabel, groups }: { label: string; options: FilterOption[]; allLabel: string; groups?: FilterGroup[] }) {
  const [value, setValue] = useState<string[]>([]);
  return <ChecklistFilter label={label} options={options} value={value} onChange={setValue} allLabel={allLabel} groups={groups} />;
}

/**
 * Kilowatt's filter controls, one for each kind of filter, drawn in a `FilterBar` filter's popover and in the Filters
 * field's sheet. `src/components/filterItems` builds the bar's items with them.
 */
const meta = {
  title: 'Inputs/FilterControls',
  component: ChecklistFilter,
  subcomponents: { SegmentFilter, RadioListFilter, TogglesFilter },
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Checkbox', 'TextField', 'ToggleButton', 'ToggleButtonGroup', 'Radio', 'Select', 'FormControlLabel'] },
  args: { label: 'Property Types', options: types, value: [], onChange: () => {}, allLabel: 'All Property Types' },
  decorators: [
    (Story) => (
      <Box sx={{ width: 400, maxWidth: '100%' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof ChecklistFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Pick several: nothing ticked is every option. Each option counts its rows; one with none is disabled, not hidden. */
export const ChecklistStory: Story = {
  name: 'Checklist',
  render: () => <Checklist label="Property Types" options={types} allLabel="All Property Types" />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('All Property Types')).toBeVisible();
    await expect(canvas.getByRole('checkbox', { name: /Hotel/ })).toBeDisabled();
    await userEvent.click(canvas.getByRole('checkbox', { name: /Office/ }));
    await expect(canvas.getByText('1 of 4 chosen')).toBeVisible();
    // The list has no Clear of its own: the popover's footer holds the one Clear (FilterBar).
    await expect(canvas.queryByRole('button', { name: 'Clear' })).toBeNull();
    await userEvent.click(canvas.getByRole('checkbox', { name: /Office/ }));
    await expect(canvas.getByText('All Property Types')).toBeVisible();
  },
};

/** Past eight options the checklist has a search over it. */
export const Searchable: Story = {
  render: () => <Checklist label="Cities" options={cities} allLabel="All Cities" />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search Cities' }), 'da');
    await expect(canvas.getAllByRole('checkbox')).toHaveLength(1);
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search Cities' }), 'x');
    await expect(canvas.getByRole('status')).toHaveTextContent('No cities match “dax”.');
  },
};

/** `groups` lists named sets first: one tick chooses a set's options together. */
export const Grouped: Story = {
  render: () => <Checklist label="Collection Methods" options={methods} allLabel="All Collection Methods" groups={methodGroups} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: /^Metered/ }));
    await expect(canvas.getByRole('checkbox', { name: /^Smart Meters/ })).toBeChecked();
    await expect(canvas.getByText('2 of 3 chosen')).toBeVisible();
  },
};

/** Two to six exclusive choices, or the steps of a threshold: segmented buttons, one always chosen. */
export const Segments: Story = {
  render: function Render() {
    const [value, setValue] = useState('any');
    return (
      <SegmentFilter
        label="End of Life Within"
        options={[
          { value: 'any', label: 'Any', count: 24 },
          { value: '6', label: '6 mo', count: 2 },
          { value: '12', label: '12 mo', count: 5 },
          { value: '24', label: '24 mo', count: 9 },
        ]}
        value={value}
        onChange={setValue}
      />
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^12 mo/ }));
    await expect(canvas.getByRole('button', { name: /^12 mo/ })).toHaveAttribute('aria-pressed', 'true');
  },
};

/** One choice from a list too long for segments: radio buttons, under headings where the options come in groups. */
export const RadioList: Story = {
  name: 'Radio list',
  render: function Render() {
    const [value, setValue] = useState('none');
    return (
      <RadioListFilter
        label="Benchmark"
        options={[
          { value: 'none', label: 'No Benchmark' },
          { value: 'peers', label: 'Similar Properties', group: 'Portfolio' },
          { value: 'top', label: 'Top Quarter', group: 'Portfolio' },
          { value: 'median', label: 'National Median', group: 'Published' },
          { value: 'law', label: 'Local Law Limit', group: 'Published', disabled: true },
        ]}
        value={value}
        onChange={setValue}
      />
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Top Quarter' }));
    await expect(canvas.getByRole('radio', { name: 'Top Quarter' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: 'Local Law Limit' })).toBeDisabled();
  },
};

/** Several yeses and nos under one name, each its own setting with its own default. */
export const Toggles: Story = {
  render: function Render() {
    const [normalized, setNormalized] = useState(true);
    const [calendarized, setCalendarized] = useState(false);
    return (
      <TogglesFilter
        label="Adjustments"
        options={[
          { id: 'weather', label: 'Weather Normalized', checked: normalized, onChange: setNormalized, fallback: true },
          { id: 'calendar', label: 'Calendarized', checked: calendarized, onChange: setCalendarized },
        ]}
      />
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Calendarized' }));
    await expect(canvas.getByRole('checkbox', { name: 'Calendarized' })).toBeChecked();
  },
};

/** One yes or no (`toggleItem`): a toggle button on the bar's row, a switch inside the Filters field. */
export const Toggle: Story = {
  render: function Render() {
    const [late, setLate] = useState(false);
    return <FilterBar items={[toggleItem({ id: 'late', label: 'Late Only', checked: late, onChange: setLate })]} />;
  },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Late Only', pressed: false });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  },
};

/** One choice from a plain list (`menuItem`): a select on the bar's row, a detail such as a unit at each option's right. */
export const MenuStory: Story = {
  name: 'Menu',
  render: function Render() {
    const [utility, setUtility] = useState('energy');
    return (
      <FilterBar
        items={[
          menuItem({
            id: 'utility',
            label: 'Utility',
            options: [
              { value: 'energy', label: 'Energy', detail: 'kBtu' },
              { value: 'electricity', label: 'Electricity', detail: 'kWh' },
              { value: 'water', label: 'Water', detail: 'gal' },
            ],
            value: utility,
            fallback: 'energy',
            onChange: setUtility,
          }),
        ]}
      />
    );
  },
};

const statuses: FilterOption<'active' | 'invited' | 'deactivated'>[] = [
  { value: 'active', label: 'Active', count: 18 },
  { value: 'invited', label: 'Invited', count: 4 },
  { value: 'deactivated', label: 'Deactivated', count: 3 },
];

/**
 * A checklist whose default isn't all (`listItem`'s `fallback`): set only away from its default, which Clear returns
 * it to, and named on the row by `fallbackSummary`.
 */
export const Defaulted: Story = {
  render: function Render() {
    const [status, setStatus] = useState<('active' | 'invited' | 'deactivated')[]>(['active', 'invited']);
    return (
      <FilterBar
        items={[
          listItem({ id: 'status', label: 'Status', options: statuses, value: status, onChange: setStatus, allLabel: 'All Statuses', fallback: ['active', 'invited'], fallbackSummary: 'All but Deactivated' }),
        ]}
      />
    );
  },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('combobox', { name: 'Status' });
    await expect(field).toHaveValue('All but Deactivated');
    // At its default nothing is set, so there's no chip.
    await expect(canvas.queryByRole('group', { name: 'Active filters' })).toBeNull();
    await userEvent.click(field);
    const popover = await screen.findByRole('dialog', { name: 'Status' });
    await userEvent.click(within(popover).getByRole('checkbox', { name: /Invited/ }));
    await expect(field).toHaveValue('Active');
    await userEvent.click(within(popover).getByRole('button', { name: 'Clear' }));
    await expect(field).toHaveValue('All but Deactivated');
  },
};
