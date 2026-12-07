import { useMemo, useRef, useState, type ReactNode } from 'react';
import Button from '@mui/material/Button';
import CardActions from '@mui/material/CardActions';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableFooter from '@mui/material/TableFooter';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { fetchList } from 'src/api/queries';
import { heatColors, heatEnd, type HeatEnd } from 'src/charts/deviation';
import { fromQuery } from 'src/api/state';
import { Icon } from 'src/icons';
import { AsyncContent } from 'src/components/AsyncContent';
import { CellText } from 'src/components/CellText';
import { PropertyCell } from 'src/components/EntityCell';
import { DataMark } from 'src/components/DataMark';
import { HeaderLabel } from 'src/components/HeaderLabel';
import { usePagedRows } from 'src/components/usePagedRows';
import { monthlyUseGrid, monthlyVariance, monthNames, varianceBuildings } from 'src/fixtures/charts';
import { createSchemeTheme } from 'src/mui/theme';
import { useResolvedScheme } from 'src/mui/useResolvedScheme';
import { inCard } from 'src/stories/decorators';

type Building = { name: string; city: string; state: string; area: number; energy: number | null; cost: number | null; emissions: number | null };

/** Sample buildings. A building with no reading this period has `null`, shown as the missing mark, never a bare dash and never 0. */
const buildings: Building[] = [
  { name: '120 Broadway', city: 'New York', state: 'NY', area: 1800000, energy: 61240, cost: 11023, emissions: 18.4 },
  { name: '1 World Trade Center', city: 'New York', state: 'NY', area: 3000000, energy: 98410, cost: 17714, emissions: 29.5 },
  { name: '350 Park Avenue', city: 'New York', state: 'NY', area: 570000, energy: 24875, cost: 4478, emissions: 7.5 },
  { name: '200 Vesey Street', city: 'New York', state: 'NY', area: 1500000, energy: 52930, cost: 9527, emissions: 15.9 },
  { name: '4 Times Square', city: 'New York', state: 'NY', area: 1600000, energy: null, cost: null, emissions: null },
  { name: '599 Lexington Avenue', city: 'New York', state: 'NY', area: 1000000, energy: 38120, cost: 6862, emissions: 11.4 },
  { name: '55 Water Street', city: 'New York', state: 'NY', area: 3800000, energy: 112650, cost: 20277, emissions: 33.8 },
  { name: '1000 Darrell Waltrip Drive', city: 'Lebanon', state: 'TN', area: 260000, energy: 14310, cost: 1860, emissions: 6.1 },
  { name: '1285 Avenue of the Americas', city: 'New York', state: 'NY', area: 1900000, energy: 66480, cost: 11966, emissions: 19.9 },
  { name: '11 Madison Avenue', city: 'New York', state: 'NY', area: 2300000, energy: 79205, cost: 14257, emissions: 23.8 },
  { name: '1633 Broadway', city: 'New York', state: 'NY', area: 2600000, energy: 87960, cost: 15833, emissions: 26.4 },
  { name: '300 Madison Avenue', city: 'New York', state: 'NY', area: 1100000, energy: 41760, cost: 7517, emissions: 12.5 },
];

const number = new Intl.NumberFormat('en-US');
const tonnes = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const intensity = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** The cell for a reading: the formatted number, or the missing mark (`DataMark`) when there isn't one. */
const reading = (value: number | null, format: Intl.NumberFormat = number): ReactNode =>
  value === null ? <DataMark reason="No reading has arrived for this period." /> : format.format(value);

/**
 * MUI's `Table` with its `TableContainer`, `TableHead`, `TableBody`, `TableRow`, `TableCell`, `TableFooter`
 * and `TableSortLabel`, used as MUI documents them. Kilowatt has no wrapper: the theme's departures
 * (Foundations → MUI departures) are the only differences from stock MUI. Every story shows the table as it
 * ships, straight in an outlined `Card` under a `CardHeader`, with no `CardContent`.
 */
const meta = {
  title: 'Data display/Table',
  component: Table,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: {
    muiComponents: ['Table', 'TableContainer', 'TableHead', 'TableBody', 'TableRow', 'TableCell', 'TableFooter', 'TableSortLabel', 'TablePagination'],
    card: { title: 'Building Energy' },
  },
  decorators: [inCard],
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A read-only table: text left, numbers right, each header aligned with its column. A missing reading is the missing mark, never 0. */
export const Basic: Story = {
  render: () => (
    <TableContainer>
      <Table aria-label="Building energy">
        <TableHead>
          <TableRow>
            <TableCell>Property</TableCell>
            <TableCell>City</TableCell>
            <TableCell align="right">Energy (kWh)</TableCell>
            <TableCell align="right">Cost</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {buildings.slice(0, 5).map(({ name, city, energy, cost }) => (
            <TableRow key={name}>
              <TableCell component="th" scope="row">
                {name}
              </TableCell>
              <TableCell>{city}</TableCell>
              <TableCell align="right">{reading(energy)}</TableCell>
              <TableCell align="right">{reading(cost, dollars)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  ),
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table', { name: 'Building energy' });
    await expect(table).toBeVisible();
    await expect(canvas.getByRole('rowheader', { name: '120 Broadway' })).toBeVisible();
    await expect(canvas.getAllByRole('img', { name: /^Missing\./ })).toHaveLength(2);
  },
};

/** The controls inside a row that act on their own: a click on one doesn't open the row. */
const rowControl = 'a, button, input, label, [role="button"], [role="checkbox"], [role="menuitem"]';

/**
 * Whole rows open: every row that stands for one object opens what its name opens. The name is a real link (so it opens
 * in a new tab, and is the keyboard's way in); a click anywhere else on the row opens the same, and a click on a control
 * inside a cell acts on that control only. Every body cell holds one line: a long finding is cut and faded (`CellText`).
 */
export const WholeRowsOpen: Story = {
  name: 'Whole rows open',
  render: function Render() {
    const [opened, setOpened] = useState<string | null>(null);
    const rows = [
      { name: 'Highpoint 1', address: '1600 Wynkoop Street, Denver, CO', finding: 'Overnight base load rose after the chiller plant schedule changed', energy: 61240 },
      { name: 'Mesa Commons', address: '410 Mesa Avenue, Tempe, AZ', finding: 'Gas use flat', energy: 24875 },
      { name: 'Harbor Point', address: '88 Harbor Way, Austin, TX', finding: 'Weekend lighting left on in the parking structure since the last retrofit', energy: 52930 },
    ];
    return (
      <>
        <TableContainer>
          <Table aria-label="Properties with findings">
            <TableHead>
              <TableRow>
                <TableCell><HeaderLabel>Property</HeaderLabel></TableCell>
                <TableCell><HeaderLabel>Finding</HeaderLabel></TableCell>
                <TableCell align="right"><HeaderLabel>Energy (kWh)</HeaderLabel></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => {
                const open = () => setOpened(row.name);
                return (
                  <TableRow
                    key={row.name}
                    hover
                    selected={opened === row.name}
                    sx={{ cursor: 'pointer' }}
                    onClick={(event) => {
                      for (let el: Element | null = event.target as Element; el && el !== event.currentTarget; el = el.parentElement) if (el.matches(rowControl)) return;
                      // A click that ends a text selection selects; it doesn't open.
                      if (window.getSelection()?.toString()) return;
                      open();
                    }}
                  >
                    <TableCell component="th" scope="row">
                      <PropertyCell name={row.name} address={row.address}>
                        <Link
                          href={`#${row.name}`}
                          onClick={(event) => {
                            event.preventDefault();
                            open();
                          }}
                        >
                          {row.name}
                        </Link>
                      </PropertyCell>
                    </TableCell>
                    <TableCell>
                      <CellText>{row.finding}</CellText>
                    </TableCell>
                    <TableCell align="right">{number.format(row.energy)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography role="status" variant="body2" sx={{ px: 2, py: 1 }}>
          {opened ? `Opened ${opened}` : ''}
        </Typography>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Gas use flat'));
    await expect(canvas.getByRole('status')).toHaveTextContent('Opened Mesa Commons');
    await userEvent.click(canvas.getByRole('link', { name: 'Harbor Point' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Opened Harbor Point');
  },
};

type SortKey = 'name' | 'energy';
type Sort = { key: SortKey; direction: 'asc' | 'desc' } | null;

/** A header click: a new column sorts ascending, then descending, then off, back to the list's own order. */
const nextSort = (current: Sort, key: SortKey): Sort => {
  if (current?.key !== key) return { key, direction: 'asc' };
  return current.direction === 'asc' ? { key, direction: 'desc' } : null;
};

/** The rows in the sort's order, or as given with no sort. A missing value sorts as zero: first ascending, last descending. */
const sortRows = (rows: Building[], sort: Sort) => {
  if (!sort) return rows;
  const sign = sort.direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a[sort.key];
    const y = b[sort.key];
    if (typeof x === 'string' && typeof y === 'string') return sign * x.localeCompare(y, undefined, { numeric: true });
    return sign * (Number(x ?? 0) - Number(y ?? 0));
  });
};

function SortableTable() {
  const [sort, setSort] = useState<Sort>(null);
  const rows = useMemo(() => sortRows(buildings.slice(0, 5), sort), [sort]);
  const direction = (key: SortKey) => (sort?.key === key ? sort.direction : false);
  return (
    <TableContainer>
      <Table aria-label="Building energy">
        <TableHead>
          <TableRow>
            <TableCell sortDirection={direction('name')}>
              <TableSortLabel
                active={sort?.key === 'name'}
                direction={direction('name') || 'asc'}
                onClick={() => setSort(nextSort(sort, 'name'))}
              >
                Property
              </TableSortLabel>
            </TableCell>
            <TableCell align="right" sortDirection={direction('energy')}>
              <TableSortLabel
                active={sort?.key === 'energy'}
                direction={direction('energy') || 'asc'}
                onClick={() => setSort(nextSort(sort, 'energy'))}
              >
                Energy (kWh)
              </TableSortLabel>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map(({ name, energy }) => (
            <TableRow key={name}>
              <TableCell component="th" scope="row">
                {name}
              </TableCell>
              <TableCell align="right">{reading(energy)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/** Rows people compare: a header click sorts ascending, then descending, then off. A missing value sorts as zero and keeps its mark. */
export const Sortable: Story = {
  render: () => <SortableTable />,
  play: async ({ canvas }) => {
    const energy = canvas.getByRole('columnheader', { name: 'Energy (kWh)' });
    await expect(energy).not.toHaveAttribute('aria-sort');
    await userEvent.click(canvas.getByRole('button', { name: 'Energy (kWh)' }));
    await waitFor(() => expect(energy).toHaveAttribute('aria-sort', 'ascending'));
    // The building with no reading sorts as zero: first ascending.
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('4 Times Square');
    await userEvent.click(canvas.getByRole('button', { name: 'Energy (kWh)' }));
    await waitFor(() => expect(energy).toHaveAttribute('aria-sort', 'descending'));
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('1 World Trade Center');
    await expect(canvas.getAllByRole('rowheader')[4]).toHaveTextContent('4 Times Square');
    // The third click turns the sort off: the list's own order.
    await userEvent.click(canvas.getByRole('button', { name: 'Energy (kWh)' }));
    await waitFor(() => expect(energy).not.toHaveAttribute('aria-sort'));
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('120 Broadway');
  },
};

function SelectableTable() {
  const rows = buildings.slice(0, 5);
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (name: string) =>
    setSelected((names) => (names.includes(name) ? names.filter((other) => other !== name) : [...names, name]));
  return (
    <>
      {selected.length > 0 && (
        <Stack
          direction="row"
          role="group"
          aria-label="Selected rows"
          sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 2, px: 2, pb: 2 }}
        >
          <Typography variant="body2" role="status">
            {`${number.format(selected.length)} ${selected.length === 1 ? 'property' : 'properties'} selected`}
          </Typography>
          <Button variant="contained">Analyse</Button>
        </Stack>
      )}
      <TableContainer>
        <Table aria-label="Building energy">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  slotProps={{ input: { 'aria-label': 'Select all buildings' } }}
                  checked={selected.length === rows.length}
                  indeterminate={selected.length > 0 && selected.length < rows.length}
                  onChange={(event) => setSelected(event.target.checked ? rows.map(({ name }) => name) : [])}
                />
              </TableCell>
              <TableCell>Property</TableCell>
              <TableCell align="right">Energy (kWh)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map(({ name, energy }) => (
              <TableRow key={name} selected={selected.includes(name)}>
                <TableCell padding="checkbox">
                  <Checkbox
                    slotProps={{ input: { 'aria-label': `Select ${name}` } }}
                    checked={selected.includes(name)}
                    onChange={() => toggle(name)}
                  />
                </TableCell>
                <TableCell component="th" scope="row">
                  {name}
                </TableCell>
                <TableCell align="right">{reading(energy)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}

/** Rows chosen for a bulk action: a `Checkbox` in a `padding="checkbox"` cell, `selected` on the row, and a bar above the table that counts them and holds their actions. */
export const Selectable: Story = {
  render: () => <SelectableTable />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select 350 Park Avenue' }));
    await expect(canvas.getByRole('checkbox', { name: 'Select 350 Park Avenue' })).toBeChecked();
    await expect(canvas.getByRole('checkbox', { name: 'Select all buildings' })).toHaveAttribute(
      'data-indeterminate',
      'true',
    );
    await expect(canvas.getByRole('status')).toHaveTextContent('1 property selected');
    await expect(canvas.getByRole('button', { name: 'Analyse' })).toBeVisible();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all buildings' }));
    await expect(canvas.getByRole('checkbox', { name: 'Select 120 Broadway' })).toBeChecked();
    await expect(canvas.getByRole('status')).toHaveTextContent('5 properties selected');
  },
};

type FilterKey = 'city' | 'reading';
const filterLabels: Record<FilterKey, string> = { city: 'City: New York', reading: 'Has a reading' };

function FilteredTable() {
  const [filters, setFilters] = useState<FilterKey[]>(['city', 'reading']);
  const rows = buildings.filter(
    (building) =>
      (!filters.includes('city') || building.city === 'New York') &&
      (!filters.includes('reading') || building.energy !== null),
  );
  return (
    <>
      {filters.length > 0 && (
        <Stack
          direction="row"
          role="group"
          aria-label="Active filters"
          sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, px: 2, pb: 2 }}
        >
          {filters.map((key) => (
            <Chip
              key={key}
              label={filterLabels[key]}
              onDelete={() => setFilters((current) => current.filter((other) => other !== key))}
            />
          ))}
          <Button startIcon={<Icon name="filter_alt_off" />} onClick={() => setFilters([])}>
            Clear All
          </Button>
        </Stack>
      )}
      <Typography variant="body2" role="status" sx={{ color: 'text.secondary', px: 2, pb: 1 }}>
        {`${number.format(rows.length)} of ${number.format(buildings.length)} buildings`}
      </Typography>
      <TableContainer>
        <Table aria-label="Building energy">
          <TableHead>
            <TableRow>
              <TableCell>Property</TableCell>
              <TableCell>City</TableCell>
              <TableCell align="right">Energy (kWh)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map(({ name, city, energy }) => (
              <TableRow key={name}>
                <TableCell component="th" scope="row">
                  {name}
                </TableCell>
                <TableCell>{city}</TableCell>
                <TableCell align="right">{reading(energy)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}

/** Filters in force: each one a `Chip` above the table that clears it, with Clear All beside them, and the count of rows left. */
export const ActiveFilters: Story = {
  render: () => <FilteredTable />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('10 of 12 buildings');
    // A chip's delete icon clears that one filter.
    const chips = canvas.getByRole('group', { name: 'Active filters' });
    await userEvent.click(chips.querySelector('.MuiChip-deleteIcon')!);
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('11 of 12 buildings'));
    await userEvent.click(canvas.getByRole('button', { name: 'Clear All' }));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('12 of 12 buildings'));
    await expect(canvas.queryByRole('group', { name: 'Active filters' })).toBeNull();
  },
};

/** The name column below `md`: pinned at the left on the card's surface, at most 40% of the viewport, its text on one line. */
const pinnedColumn: SxProps<Theme> = {
  position: { xs: 'sticky', md: 'static' },
  left: 0,
  zIndex: { xs: 1, md: 'auto' },
  bgcolor: { xs: 'background.level3', md: 'transparent' },
  maxWidth: { xs: '40vw', md: 'none' },
  overflow: { xs: 'hidden', md: 'visible' },
  textOverflow: 'ellipsis',
};

/** On a phone: the name column stays pinned at the left while the other columns scroll sideways in the table's own named region. */
export const PinnedColumn: Story = {
  globals: { viewport: { value: 'phone' } },
  render: () => (
    <TableContainer role="region" aria-label="Building energy, scrollable" tabIndex={0}>
      <Table aria-label="Building energy" sx={{ '& .MuiTableCell-root': { whiteSpace: 'nowrap' } }}>
        <TableHead>
          <TableRow>
            <TableCell sx={pinnedColumn}>Property</TableCell>
            <TableCell>City</TableCell>
            <TableCell align="right">Area (sq ft)</TableCell>
            <TableCell align="right">Energy (kWh)</TableCell>
            <TableCell align="right">Cost</TableCell>
            <TableCell align="right">Emissions (tCO₂e)</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {buildings.slice(0, 5).map(({ name, city, area, energy, cost, emissions }) => (
            <TableRow key={name}>
              <TableCell component="th" scope="row" sx={pinnedColumn}>
                {name}
              </TableCell>
              <TableCell>{city}</TableCell>
              <TableCell align="right">{number.format(area)}</TableCell>
              <TableCell align="right">{reading(energy)}</TableCell>
              <TableCell align="right">{reading(cost, dollars)}</TableCell>
              <TableCell align="right">{reading(emissions, tonnes)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole('region', { name: 'Building energy, scrollable' });
    await expect(region).toHaveAttribute('tabindex', '0');
    const name = canvas.getByRole('rowheader', { name: '120 Broadway' });
    await expect(getComputedStyle(name).position).toBe('sticky');
    // Scrolled sideways, the name is still at the region's left edge.
    region.scrollLeft = region.scrollWidth;
    await waitFor(() =>
      expect(Math.round(name.getBoundingClientRect().left)).toBe(Math.round(region.getBoundingClientRect().left)),
    );
  },
};

/** A long list in a fixed space: `stickyHeader` on the table, a height on the container, which people can scroll by keyboard. */
export const StickyHeader: Story = {
  render: () => (
    <TableContainer role="region" aria-label="Building energy, scrollable" tabIndex={0} sx={{ maxHeight: (theme) => theme.spacing(40) }}>
      <Table stickyHeader aria-label="Building energy">
        <TableHead>
          <TableRow>
            <TableCell>Property</TableCell>
            <TableCell align="right">Energy (kWh)</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {buildings.map(({ name, energy }) => (
            <TableRow key={name}>
              <TableCell component="th" scope="row">
                {name}
              </TableCell>
              <TableCell align="right">{reading(energy)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole('region', { name: 'Building energy, scrollable' });
    await expect(region.scrollHeight).toBeGreaterThan(region.clientHeight);
    region.scrollTop = region.scrollHeight;
    await expect(canvas.getByRole('columnheader', { name: 'Property' })).toBeVisible();
  },
};

/** More columns than the card is wide: the container scrolls sideways, inside the card, and takes keyboard focus to do it. */
export const Wide: Story = {
  render: () => (
    <TableContainer role="region" aria-label="Building energy, scrollable" tabIndex={0}>
      <Table aria-label="Building energy" sx={{ '& .MuiTableCell-root': { whiteSpace: 'nowrap' } }}>
        <TableHead>
          <TableRow>
            <TableCell>Property</TableCell>
            <TableCell>City</TableCell>
            <TableCell>State</TableCell>
            <TableCell align="right">Area (sq ft)</TableCell>
            <TableCell align="right">Energy (kWh)</TableCell>
            <TableCell align="right">Cost</TableCell>
            <TableCell align="right">Emissions (tCO₂e)</TableCell>
            <TableCell align="right">Energy intensity (kWh/sq ft)</TableCell>
            <TableCell align="right">Cost intensity ($/sq ft)</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {buildings.slice(0, 5).map(({ name, city, state, area, energy, cost, emissions }) => (
            <TableRow key={name}>
              <TableCell component="th" scope="row">
                {name}
              </TableCell>
              <TableCell>{city}</TableCell>
              <TableCell>{state}</TableCell>
              <TableCell align="right">{number.format(area)}</TableCell>
              <TableCell align="right">{reading(energy)}</TableCell>
              <TableCell align="right">{reading(cost, dollars)}</TableCell>
              <TableCell align="right">{reading(emissions, tonnes)}</TableCell>
              <TableCell align="right">{reading(energy === null ? null : energy / area, intensity)}</TableCell>
              <TableCell align="right">{reading(cost === null ? null : cost / area, intensity)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole('region', { name: 'Building energy, scrollable' });
    await expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
    await expect(getComputedStyle(canvas.getByRole('rowheader', { name: '1 World Trade Center' })).getPropertyValue('text-wrap-mode')).toBe('nowrap');
    await userEvent.tab();
    await expect(region).toHaveFocus();
  },
};

const tintedBuildings = varianceBuildings.slice(5);
const tintedMonths = monthNames.slice(4, 10);
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero', minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * The scale's ends over the card in the active scheme (Rules → Charts → A heatmap cell is an overlay): a comparison's
 * two ends on `chart.diverging` and a magnitude's on `chart.sequential[3]`, each with the opacity where its text flips.
 */
function useHeatEnds() {
  const scheme = useResolvedScheme() ?? 'light';
  return useMemo(() => {
    const { palette } = createSchemeTheme(scheme);
    const end = (color: string) => heatEnd(color, palette.background.level3, palette.text.primary, palette.chart.diverging.contrastText);
    return { below: end(palette.chart.diverging.below), above: end(palette.chart.diverging.above), magnitude: end(palette.chart.sequential[3]) };
  }, [scheme]);
}

/**
 * A cell's overlay: the end color at an opacity of its strength (0 to 1), transparent so the card shows through and
 * no change is the bare card. Text stays `text.primary` while it holds 4.5:1, then takes `chart.diverging.contrastText`.
 */
function overlay(end: HeatEnd, strength: number): SxProps<Theme> {
  const { opacity, text } = heatColors(end, strength);
  return { bgcolor: `color-mix(in srgb, ${end.color} ${Math.round(opacity * 100)}%, transparent)`, ...(text === 'contrast' && { color: 'chart.diverging.contrastText' }) };
}

/** The legend: the scale as the cells draw it, an end color fading to the card, with its ends in words and the no-data dash. */
function HeatLegend({ start, stops, end, missing }: { start: string; stops: string; end: string; missing: string }) {
  return (
    <CardActions sx={{ flexWrap: 'wrap', gap: 1, px: 2 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {start}
      </Typography>
      <Box aria-hidden sx={(theme) => ({ width: theme.spacing(18), height: theme.spacing(1.5), borderRadius: 0.5, background: `linear-gradient(to right, ${stops})` })} />
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {end}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary', ml: 2 }}>
        {missing}
      </Typography>
    </CardActions>
  );
}

/** Change on a year earlier, a row per building and a column per month. `cap` is where the tint stops growing, in percent. */
function VarianceTable({ cap }: { cap: number }) {
  const ends = useHeatEnds();
  return (
    <>
      <TableContainer role="region" aria-label="Energy use change, scrollable" tabIndex={0}>
        <Table aria-label="Energy use change on a year earlier" sx={{ '& .MuiTableCell-root': { whiteSpace: 'nowrap' } }}>
          <TableHead>
            <TableRow>
              <TableCell>Property</TableCell>
              {tintedMonths.map((month) => (
                <TableCell key={month} align="right">
                  {month}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {tintedBuildings.map((name) => (
              <TableRow key={name}>
                <TableCell component="th" scope="row">
                  {name}
                </TableCell>
                {tintedMonths.map((month) => {
                  const change = monthlyVariance.find(({ row, column }) => row === name && column === month)?.value;
                  return (
                    <Tooltip key={month} title={`${name}, ${month}: ${change === undefined ? 'nothing to compare' : `${signed.format(change)}% on a year earlier`}`}>
                      <TableCell align="right" sx={change === undefined ? undefined : overlay(change < 0 ? ends.below : ends.above, Math.abs(change) / cap)}>
                        {change === undefined ? '–' : `${signed.format(change)}%`}
                      </TableCell>
                    </Tooltip>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <HeatLegend
        start={`Less than a year earlier (${cap}% or more)`}
        stops={`${ends.below.color}, transparent 50%, ${ends.above.color}`}
        end={`More than a year earlier (${cap}% or more)`}
        missing="– Nothing to compare"
      />
    </>
  );
}

/** Every number must show: each cell an overlay of its change over a cap, less in `chart.diverging.below` and more in `above`, fading to the card at no change. */
export const TintedCells: Story = {
  parameters: { card: { title: 'Change on a Year Earlier' } },
  render: () => <VarianceTable cap={20} />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('rowheader')).toHaveLength(tintedBuildings.length);
    await expect(canvas.getByRole('table', { name: 'Energy use change on a year earlier' })).toBeVisible();
  },
};

const useRows = tintedBuildings.map((name) => tintedMonths.map((month) => monthlyUseGrid.find(({ row, column }) => row === name && column === month)!.value));
const lowestUse = Math.min(...useRows.flat());
const highestUse = Math.max(...useRows.flat());

function MagnitudeTable() {
  const { magnitude } = useHeatEnds();
  return (
    <>
      <TableContainer role="region" aria-label="Energy use, scrollable" tabIndex={0}>
        <Table aria-label="Energy use by month" sx={{ '& .MuiTableCell-root': { whiteSpace: 'nowrap' } }}>
          <TableHead>
            <TableRow>
              <TableCell>Property</TableCell>
              {tintedMonths.map((month) => (
                <TableCell key={month} align="right">
                  {`${month} (MWh)`}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {tintedBuildings.map((name, row) => (
              <TableRow key={name}>
                <TableCell component="th" scope="row">
                  {name}
                </TableCell>
                {useRows[row].map((value, month) => (
                  <Tooltip key={tintedMonths[month]} title={`${name}, ${tintedMonths[month]}: ${number.format(value)} MWh`}>
                    <TableCell align="right" sx={overlay(magnitude, (value - lowestUse) / (highestUse - lowestUse))}>
                      {number.format(value)}
                    </TableCell>
                  </Tooltip>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <HeatLegend start={`${number.format(lowestUse)} MWh`} stops={`transparent, ${magnitude.color}`} end={`${number.format(highestUse)} MWh`} missing="– No data" />
    </>
  );
}

/** A value with no midpoint: each cell an overlay of `chart.sequential[3]` at its place in the range, with the range at the legend's ends. */
export const TintedByMagnitude: Story = {
  parameters: { card: { title: 'Energy Use' } },
  render: () => <MagnitudeTable />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('table', { name: 'Energy use by month' })).toBeVisible();
  },
};

const totalEnergy = buildings.slice(0, 5).reduce((sum, { energy }) => sum + (energy ?? 0), 0);
const totalCost = buildings.slice(0, 5).reduce((sum, { cost }) => sum + (cost ?? 0), 0);

/** A sum under the rows: `TableFooter` with `variant="head"` cells, so totals read at full size. The last body row keeps its line. */
export const Totals: Story = {
  render: () => (
    <TableContainer>
      <Table aria-label="Building energy">
        <TableHead>
          <TableRow>
            <TableCell>Property</TableCell>
            <TableCell align="right">Energy (kWh)</TableCell>
            <TableCell align="right">Cost</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {buildings.slice(0, 5).map(({ name, energy, cost }) => (
            <TableRow key={name}>
              <TableCell component="th" scope="row">
                {name}
              </TableCell>
              <TableCell align="right">{reading(energy)}</TableCell>
              <TableCell align="right">{reading(cost, dollars)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell variant="head" component="th" scope="row">
              Total
            </TableCell>
            <TableCell variant="head" align="right">
              {number.format(totalEnergy)}
            </TableCell>
            <TableCell variant="head" align="right">
              {dollars.format(totalCost)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </TableContainer>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('rowheader', { name: 'Total' })).toBeVisible();
    await expect(canvas.getByRole('cell', { name: number.format(totalEnergy) })).toBeVisible();
  },
};

/** Every row in hand: `usePagedRows` gives the page's rows and the pager, and each header sits in `HeaderLabel`. */
function PagedTable() {
  const { shown, pager } = usePagedRows(buildings);
  return (
    <>
      <TableContainer>
        <Table aria-label="Building energy">
          <TableHead>
            <TableRow>
              <TableCell>
                <HeaderLabel>Property</HeaderLabel>
              </TableCell>
              <TableCell align="right">
                <HeaderLabel>Energy (kWh)</HeaderLabel>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map(({ name, energy }) => (
              <TableRow key={name}>
                <TableCell component="th" scope="row">
                  {name}
                </TableCell>
                <TableCell align="right">{reading(energy)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {pager}
    </>
  );
}

function PagedSortedTable() {
  const [sort, setSort] = useState<Sort>(null);
  const rows = useMemo(() => sortRows(buildings, sort), [sort]);
  // The sort is the reset key: a new order starts again from the first page.
  const { shown, pager } = usePagedRows(rows, sort ? `${sort.key}-${sort.direction}` : '');
  const direction = sort?.key === 'energy' ? sort.direction : false;
  return (
    <>
      <TableContainer>
        <Table aria-label="Building energy">
          <TableHead>
            <TableRow>
              <TableCell>
                <HeaderLabel>Property</HeaderLabel>
              </TableCell>
              <TableCell align="right" sortDirection={direction}>
                <TableSortLabel
                  active={Boolean(direction)}
                  direction={direction || 'asc'}
                  onClick={() => setSort(nextSort(sort, 'energy'))}
                >
                  <HeaderLabel inButton>Energy (kWh)</HeaderLabel>
                </TableSortLabel>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map(({ name, energy }) => (
              <TableRow key={name}>
                <TableCell component="th" scope="row">
                  {name}
                </TableCell>
                <TableCell align="right">{reading(energy)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {pager}
    </>
  );
}

/** Paged rows that can be sorted: pass the sort to `usePagedRows` as its reset key, so a new order returns to the first page. */
export const PagedAndSorted: Story = {
  render: () => <PagedSortedTable />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /next page/i }));
    await waitFor(() => expect(canvas.getAllByRole('rowheader')).toHaveLength(2));
    await userEvent.click(canvas.getByRole('button', { name: 'Energy (kWh)' }));
    // Back on the first page, in the new order: the building with no reading sorts as zero, first ascending.
    await waitFor(() => expect(canvas.getAllByRole('rowheader')).toHaveLength(10));
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('4 Times Square');
  },
};

/** Rows already in hand: 10, 25 or 50 a page, the pager shown only past ten rows, and each header on one line in `HeaderLabel`. */
export const Paged: Story = {
  render: () => <PagedTable />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('rowheader')).toHaveLength(10);
    await userEvent.click(canvas.getByRole('button', { name: /next page/i }));
    await waitFor(() => expect(canvas.getAllByRole('rowheader')).toHaveLength(2));
  },
};

function LoadMoreTable() {
  const region = useRef<HTMLDivElement>(null);
  const query = useInfiniteQuery({
    queryKey: ['location', 'buildings'],
    queryFn: ({ pageParam }) => fetchList('location', { parent_location_id__isnull: true, ordering: 'name', page_size: 5, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: ({ next }) => (next ? (new URL(next, window.location.origin).searchParams.get('cursor') ?? undefined) : undefined),
  });
  const rows = query.data?.pages.flatMap(({ results }) => results) ?? [];
  const state = fromQuery(query, { isEmpty: ({ pages }) => pages[0].results.length === 0 });
  const loadMore = async () => {
    const { hasNextPage } = await query.fetchNextPage();
    // The button goes with the last page; keep keyboard focus in the table rather than losing it.
    if (!hasNextPage) region.current?.focus();
  };
  return (
    <AsyncContent state={state} height={320} loadingLabel="Loading buildings" emptyText="No buildings in this portfolio.">
      <TableContainer ref={region} role="region" aria-label="Buildings, scrollable" tabIndex={0}>
        <Table aria-label="Buildings">
          <TableHead>
            <TableRow>
              <TableCell>Property</TableCell>
              <TableCell>City</TableCell>
              <TableCell>State</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((building) => (
              <TableRow key={building.id}>
                <TableCell component="th" scope="row">
                  {building.name}
                </TableCell>
                <TableCell>{building.city ?? '–'}</TableCell>
                <TableCell>{building.state ?? '–'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <CardActions sx={{ justifyContent: 'space-between' }}>
        <Typography variant="body2" role="status" sx={{ color: 'text.secondary', px: 1 }}>
          Showing {number.format(rows.length)} buildings
        </Typography>
        {query.hasNextPage && (
          <Button loading={query.isFetchingNextPage} onClick={loadMore}>
            Load More
          </Button>
        )}
      </CardActions>
    </AsyncContent>
  );
}

/** A cursor-paged list: rows add up with `useInfiniteQuery`, the running count is announced, and focus stays in the table at the end. */
export const LoadMore: Story = {
  render: () => <LoadMoreTable />,
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: 'Load More' });
    const region = canvas.getByRole('region', { name: 'Buildings, scrollable' });
    await expect(canvas.getByRole('status')).toHaveTextContent('Showing 5 buildings');
    await userEvent.click(button);
    await waitFor(() => expect(canvas.getByRole('status')).not.toHaveTextContent('Showing 5 buildings'));
    await waitFor(() => expect(canvas.getAllByRole('row').length).toBeGreaterThan(6));
    await waitFor(() => expect(region).toHaveFocus());
    await expect(canvas.getByRole('region', { name: 'Buildings, scrollable' })).toBe(region);
  },
};

/** First load: `AsyncContent` holds the table's space with a skeleton, named for screen readers. */
export const Loading: Story = {
  render: () => (
    <AsyncContent state={{ status: 'loading' }} height={320} loadingLabel="Loading buildings">
      <Table aria-label="Buildings" />
    </AsyncContent>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Loading buildings' })).toBeVisible();
  },
};

/** Nothing to list: `AsyncContent` says what has no data, in place of a table of empty rows. */
export const Empty: Story = {
  render: () => (
    <AsyncContent state={{ status: 'empty' }} height={320} emptyText="No buildings in this portfolio.">
      <Table aria-label="Buildings" />
    </AsyncContent>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No buildings in this portfolio.')).toBeVisible();
  },
};

/** The request failed: `AsyncContent` shows the message and Retry in the table's space. */
export const Failed: Story = {
  render: () => (
    <AsyncContent state={{ status: 'error', error: 'The buildings didn’t load.', onRetry: fn() }} height={320}>
      <Table aria-label="Buildings" />
    </AsyncContent>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('The buildings didn’t load.');
    await expect(canvas.getByRole('button', { name: 'Retry' })).toBeVisible();
  },
};
