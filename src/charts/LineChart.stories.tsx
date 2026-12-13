import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { LineChart } from 'src/charts/LineChart';
import { scoreBands } from 'src/charts/meanings';
import {
  buildingDailyUse,
  buildings,
  dailyScore,
  dailyUse,
  dailyUseAndTemperature,
  emissionsProjectedFrom,
  emissionsTarget,
  monthlyEmissions,
  pathwayProjectedFrom,
  scoreBenchmark,
  yearlyPathways,
} from 'src/fixtures/charts';
import { clickPlot, hasPlot, hoverPlot, plotLabels, zoomPlot } from 'src/stories/chartClicks';
import { inCard } from 'src/stories/decorators';

const kWh = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0, signDisplay: 'never' });
const total = (rows: Record<string, number>[], field: string) => rows.reduce((sum, row) => sum + row[field], 0);
const change = total(dailyUse, 'current') / total(dailyUse, 'previous') - 1;
const peak = dailyUse.reduce((max, row) => (row.current > max.current ? row : max));
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const largest = buildings[0];

const single = [{ field: 'current', name: 'Energy use' }];
const highlight = [
  { field: 'current', name: 'This period' },
  { field: 'previous', name: 'Previous 30 days', neutral: true, dashed: true },
];
const comparison = buildings.map((name, b) => ({ field: `b${b}`, name }));
const twoUnits = [
  { field: 'current', name: 'Energy use' },
  { field: 'temperature', name: 'Outdoor temperature', neutral: true, right: true },
];
const fahrenheit = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const target = [{ value: 1100, label: 'Daily target' }];
const overTarget = dailyUse.filter((row) => row.current > 1100).length;
const nightLoad = [{ from: Date.UTC(2026, 8, 14), to: Date.UTC(2026, 8, 18), label: 'High night load' }];
const projected = [{ field: 'emissions', name: 'Emissions', projectedFrom: emissionsProjectedFrom }];
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const lastMonth = monthlyEmissions[monthlyEmissions.length - 1];
const scored = [{ field: 'score', name: 'Maintenance score', bands: scoreBands, markers: 'last' as const }];
const lowest = dailyScore.reduce((min, row) => (row.score < min.score ? row : min));
const latest = dailyScore[dailyScore.length - 1];
const pathways = [
  { field: 'planned', name: 'With planned projects', projectedFrom: pathwayProjectedFrom },
  { field: 'unplanned', name: 'Without projects', projectedFrom: pathwayProjectedFrom },
  { field: 'crrem', name: 'CRREM 1.5 °C pathway', neutral: true },
];
const crossing = yearlyPathways.find((row) => row.planned <= row.crrem && row.date > pathwayProjectedFrom)!;
const year = (date: number) => new Date(date).getUTCFullYear();
const firstDay = dailyUseAndTemperature[0];
const lastDay = dailyUseAndTemperature[dailyUseAndTemperature.length - 1];

/** Synthetic utility cost by month, November 2025 to October 2026, in US dollars. The last two months are still being billed, so they hold only part of their cost. */
const monthlyCost = [41200, 44800, 47100, 45300, 42600, 39800, 43900, 49700, 52300, 50100, 38400, 21700].map((cost, i) => ({ date: Date.UTC(2025, 10 + i, 1), cost }));
const costSeries = [{ field: 'cost', name: 'Utility cost', markers: 'all' as const }];
const stillBilling = [
  { month: Date.UTC(2026, 8, 1), billed: 15, properties: 18 },
  { month: Date.UTC(2026, 9, 1), billed: 9, properties: 18 },
];

/**
 * Kilowatt's reference line chart: amCharts 5 through `useChart`, colored from the palette.
 * Each story shows it in a `Card` under a `CardHeader`, as it ships.
 */
const meta = {
  title: 'Charts/Line',
  component: LineChart,
  tags: ['!autodocs'],
  decorators: [inCard],
  args: { data: dailyUse, unit: 'kWh' },
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One measure over time: the line takes the first series color. */
export const Single: Story = {
  parameters: { card: { title: 'Energy Use' } },
  args: {
    series: single,
    summary: `Daily use peaked at ${kWh.format(peak.current)} kWh on ${day.format(peak.date)}, and dropped on weekends.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Daily use peaked/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/** One line is the point, the other is context: the comparison takes `neutral` and `dashed`, so it reads as a baseline, not a second series. */
export const Highlight: Story = {
  parameters: { card: { title: 'Energy Use' } },
  args: {
    series: highlight,
    summary: `This period used ${kWh.format(total(dailyUse, 'current'))} kWh, ${percent.format(change)} ${change < 0 ? 'less' : 'more'} than the previous 30 days.`,
  },
};

/** Up to six lines told apart by color, in `chart.series` order. Past six, group the smallest or show a table. */
export const Comparison: Story = {
  parameters: { card: { title: 'Energy Use by Building' } },
  args: {
    data: buildingDailyUse,
    series: comparison,
    height: 320,
    summary: `${largest} used the most energy every day; all six buildings dropped on weekends.`,
  },
};

/**
 * Two units on two value axes: energy on the left in kWh, outdoor temperature on the right in °F,
 * each unit above its axis and in the legend. The context line is `neutral`. Past two units, split the chart.
 */
export const TwoUnits: Story = {
  parameters: { card: { title: 'Energy Use and Temperature' } },
  args: {
    data: dailyUseAndTemperature,
    series: twoUnits,
    rightUnit: '°F',
    summary: `Outdoor temperature fell from ${fahrenheit.format(firstDay.temperature)}\u00a0°F to ${fahrenheit.format(lastDay.temperature)}\u00a0°F over the month, and weekday energy use stayed near ${kWh.format(1240)}\u00a0kWh.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Outdoor temperature fell/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * A chart under `CardContent`: the chart's default 16px `inset` lines its axis up with the headline
 * number above it and the card's title. `inset={1}` (8px) fits tighter; `0` runs edge to edge.
 */
export const AlignedWithContent: Story = {
  parameters: { card: { title: 'Energy Use' } },
  args: {
    series: single,
    summary: `This period used ${kWh.format(total(dailyUse, 'current'))} kWh, peaking at ${kWh.format(peak.current)} kWh on ${day.format(peak.date)}.`,
  },
  render: (args) => (
    <>
      <CardContent sx={{ pt: 0 }}>
        <Typography variant="h2" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {kWh.format(total(dailyUse, 'current'))}
          <Typography component="span" variant="body1" sx={{ color: 'text.secondary' }}>
            {'\u00a0'}kWh
          </Typography>
        </Typography>
      </CardContent>
      <LineChart {...args} />
    </>
  ),
};

/** A target or benchmark to read the line against: a dashed `references` line in `text.secondary`, labeled with its name and full value. */
export const Target: Story = {
  parameters: { card: { title: 'Energy Use' } },
  args: {
    series: single,
    references: target,
    summary: `Daily use went over the 1,100 kWh target on ${overTarget} of 30 days, all of them weekdays.`,
  },
};

/** A stretch of time with a name, such as the window a finding is about: `ranges` hatches it behind the gridlines in `bandHatch`, with no tint, named inside at the top right. */
export const TimeRanges: Story = {
  parameters: { card: { title: 'Energy Use' } },
  args: {
    series: single,
    ranges: nightLoad,
    summary: `Daily use through September, with a high night load marked from ${day.format(nightLoad[0].from)} to ${day.format(nightLoad[0].to)}.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /high night load marked/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * Measured, then projected: one line with `projectedFrom`, dashed in its own hue from the first
 * projected month, with "projected" in the tooltip. A forecast is a variant, so it never takes a second color.
 */
export const Projected: Story = {
  parameters: { card: { title: 'Emissions' } },
  args: {
    data: monthlyEmissions,
    series: projected,
    unit: 'tCO₂e',
    interval: 'month',
    references: [{ value: emissionsTarget, label: '2027 target' }],
    summary: `Emissions are measured to October 2026 and projected to ${month.format(lastMonth.date)}, falling to ${kWh.format(lastMonth.emissions)} tCO₂e a month, under the ${kWh.format(emissionsTarget)} tCO₂e target outside winter.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /projected to/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * A score in its bands: `bands` colors the line by status (success, warning, error) band by band and
 * names the band in the tooltip; `markers: 'last'` marks today's score. A chart colored by status has no
 * other colored line.
 */
export const ScoreBands: Story = {
  parameters: { card: { title: 'Maintenance Score' } },
  args: {
    data: dailyScore,
    series: scored,
    unit: 'pts',
    max: 100,
    references: [{ value: scoreBenchmark, label: 'Portfolio benchmark' }],
    summary: `The maintenance score fell from excellent to ${lowest.score} (poor) on ${day.format(lowest.date)}, then recovered to ${latest.score}, above the ${scoreBenchmark}-point benchmark.`,
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /maintenance score fell/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * Year by year against a pathway: `interval="year"`. Two scenarios, told apart by series color, read
 * against the CRREM pathway, which is context and `neutral`. The do-nothing scenario starts where it parts
 * from the plan; both are dashed where they're projected.
 */
export const Pathways: Story = {
  parameters: { card: { title: 'Emissions Pathways' } },
  args: {
    data: yearlyPathways,
    series: pathways,
    unit: 'tCO₂e',
    interval: 'year',
    height: 320,
    summary: `With its planned projects the portfolio falls under the CRREM 1.5 °C pathway in ${year(crossing.date)}; without them it stays above it through 2050.`,
  },
};

/** Trailing months still being billed: `stillBilling` dashes the line into them, hollows their markers and says how many properties are billed so far, in the tooltip and under the chart. */
export const StillBeingBilled: Story = {
  name: 'Still being billed',
  parameters: { card: { title: 'Utility Cost' } },
  args: {
    unit: 'USD',
    data: monthlyCost,
    series: costSeries,
    interval: 'month',
    stillBilling,
    summary:
      'Utility cost by month, November 2025 to October 2026, peaking in July 2026. September and October 2026 are still being billed: 15 and 9 of 18 properties have a bill so far.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /still being billed/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
    await expect(canvas.getByText(/^Still being billed: .+, 15 of 18 properties; .+, 9 of 18 properties$/)).toBeVisible();
  },
};

/** Synthetic data coverage by month, November 2025 to October 2026, in percent. */
const monthlyCoverage = [72, 72, 81, 64.5, 64.5, 88, 93.4, 93.4, 100, 100, 96.8, 91].map((coverage, i) => ({ date: Date.UTC(2025, 10 + i, 1), coverage }));
const coverageSeries = [{ field: 'coverage', name: 'Data coverage' }];

/**
 * One coverage percentage for each whole month: `step` draws it flat from the month's first day to its last, with a
 * riser to the next, so nothing reads as a value between months.
 */
export const MonthlyCoverage: Story = {
  name: 'Monthly coverage',
  parameters: { card: { title: 'Data Coverage' } },
  args: {
    unit: '%',
    data: monthlyCoverage,
    series: coverageSeries,
    interval: 'month',
    step: true,
    max: 100,
    summary: 'Data coverage by month, November 2025 to October 2026: lowest at 64.5% in February and March 2026, 100% in July and August, and 91% in October.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /Data coverage by month/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/** Water use by month, synthetic, with no reading for March 2026: the row is there with its date and no value. */
const waterByMonth: Record<string, number>[] = [3120, 2980, undefined, 3340, 3610, 3890].map((water, i) => ({
  date: Date.UTC(2026, i, 1),
  ...(water === undefined ? {} : { water }),
}));
const waterSeries = [{ field: 'water', name: 'Water use', markers: 'all' as const }];

/** A month with no value breaks the line; with `onMissingClick`, a click on its place in the plot hands back its row, so the page can open what explains the gap. */
export const MissingPeriod: Story = {
  name: 'Missing period',
  parameters: { card: { title: 'Water Use' } },
  args: {
    unit: 'gal',
    data: waterByMonth,
    series: waterSeries,
    interval: 'month',
    onMissingClick: fn(),
    summary: 'Water use by month, January to June 2026, rising to 3,890 gallons in June; March has no reading.',
  },
  play: async ({ args, canvas }) => {
    const figure = canvas.getByRole('figure', { name: /March has no reading/ });
    await waitFor(() => expect(hasPlot(figure)).toBe(true));
    // January has a value, so a click on it is not a missing period's; March, the third of six, has none.
    // The axis may still be settling when the plot first has a width, so click until the missing period answers.
    await waitFor(() => {
      clickPlot(figure, 2.5 / 6);
      expect(args.onMissingClick).toHaveBeenCalledWith({ date: Date.UTC(2026, 2, 1) });
    });
    clickPlot(figure, 0.5 / 6);
    await expect(args.onMissingClick).not.toHaveBeenCalledWith(expect.objectContaining({ date: Date.UTC(2026, 0, 1) }));
  },
};

/** Every month opens: `onPeriodClick` hands back the row of the month clicked, with a value or without one, so the page can open its details. */
export const OpenAPeriod: Story = {
  name: 'Open a period',
  parameters: { card: { title: 'Water Use' } },
  args: {
    unit: 'gal',
    data: waterByMonth,
    series: waterSeries,
    interval: 'month',
    onPeriodClick: fn(),
    summary: 'Water use by month, January to June 2026, each month opening its details; March has no reading.',
  },
  play: async ({ args, canvas }) => {
    const figure = canvas.getByRole('figure', { name: /each month opening its details/ });
    await waitFor(() => expect(hasPlot(figure)).toBe(true));
    await waitFor(() => {
      clickPlot(figure, 0.5 / 6);
      expect(args.onPeriodClick).toHaveBeenCalledWith({ date: Date.UTC(2026, 0, 1), water: 3120 });
    });
    clickPlot(figure, 2.5 / 6);
    await expect(args.onPeriodClick).toHaveBeenCalledWith({ date: Date.UTC(2026, 2, 1) });
  },
};

/** The period under the pointer: `onHover` gives the page its row as the pointer moves over the plot, and none when it leaves. */
export const FollowThePointer: Story = {
  name: 'Follow the pointer',
  parameters: { card: { title: 'Water Use' } },
  args: {
    unit: 'gal',
    data: waterByMonth,
    series: waterSeries,
    interval: 'month',
    onHover: fn(),
    summary: 'Water use by month, January to June 2026, rising to 3,890 gallons in June; March has no reading.',
  },
  play: async ({ args, canvas }) => {
    const figure = canvas.getByRole('figure', { name: /rising to 3,890 gallons/ });
    await waitFor(() => expect(hasPlot(figure)).toBe(true));
    await waitFor(() => {
      hoverPlot(figure, 1.5 / 6);
      expect(args.onHover).toHaveBeenCalledWith({ date: Date.UTC(2026, 1, 1), water: 2980 });
    });
  },
};

/** Synthetic coverage over two years, before and after metering began in May 2025. */
const longCoverage = Array.from({ length: 24 }, (_, i) => ({ date: Date.UTC(2024, 10 + i, 1), coverage: i < 6 ? 0 : Math.min(100, 58 + i * 2.5) }));
const coverageSpans = [
  { from: Date.UTC(2024, 10, 1), to: Date.UTC(2025, 4, 1), label: 'Before Enertiv' },
  { from: Date.UTC(2025, 10, 1), to: Date.UTC(2026, 10, 1), label: 'Shown', selected: true },
];

/**
 * The months a page shows, of a longer series: a range with `selected` is a tint of the first series' color with no
 * edges, so it reads apart from a named span's hatching (Before Enertiv) beside it.
 */
export const ShownMonths: Story = {
  name: 'Shown months',
  parameters: { card: { title: 'Data Coverage' } },
  args: {
    unit: '%',
    data: longCoverage,
    series: coverageSeries,
    interval: 'month',
    step: true,
    max: 100,
    ranges: coverageSpans,
    summary: 'Data coverage by month over two years: none before metering began in May 2025, rising to 100% by November 2026; the last 12 months are the ones shown.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /the last 12 months are the ones shown/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * A named span's name sits at the band's top, against its right edge, on the card surface (`bandName`), and follows the
 * band as the axis zooms: zoomed into the months after metering began, with only the end of Before Enertiv in view, the
 * name stays inside the plot at the band's edge; zoomed past the band, it has none.
 */
export const NamedSpanZoomed: Story = {
  name: 'Named span, zoomed',
  parameters: { card: { title: 'Data Coverage' } },
  args: {
    unit: '%',
    data: longCoverage,
    series: coverageSeries,
    interval: 'month',
    step: true,
    max: 100,
    ranges: [coverageSpans[0]],
    summary: 'Data coverage by month over two years, zoomed to the end of the time before Enertiv and the year after it: none before metering began in May 2025, rising to 100% by November 2026.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /zoomed to the end of the time before Enertiv/ });
    await waitFor(() => expect(hasPlot(figure)).toBe(true));
    zoomPlot(figure, 0.15, 1);
    await waitFor(() => expect(plotLabels(figure)).toContain('Before Enertiv'));
  },
};

/** Synthetic cumulative savings by month: a project's cost first, then the savings that pay it back. */
const cumulativeSavings = [-42000, -38500, -34200, -29400, -24100, -18600, -13300, -8200, -2900, 2600, 8100, 13900].map((savings, i) => ({ date: Date.UTC(2026, i, 1), savings }));

/** A running total that can turn negative, such as cumulative savings after a project's cost: `signed` lets the value axis run below 0. */
export const Signed: Story = {
  parameters: { card: { title: 'Cumulative Cost Savings' } },
  args: {
    unit: 'USD',
    data: cumulativeSavings,
    series: [{ field: 'savings', name: 'Cumulative savings' }],
    interval: 'month',
    references: [{ value: 0, label: 'Break even' }],
    signed: true,
    summary: 'Cumulative savings start at minus $42,000 in January 2026, the project’s cost, and pass break even in October.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /pass break even in October/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/** Synthetic indoor temperature by hour over two days, in °F: cooler overnight, warmer through the working day. */
const indoorTemperature = Array.from({ length: 48 }, (_, h) => ({
  date: Date.UTC(2026, 9, 5, h),
  temperature: Math.round((70.5 + 2.5 * Math.sin(((h % 24) - 9) * (Math.PI / 12))) * 10) / 10,
}));
const comfortRange = [
  { value: 68, label: 'Low limit' },
  { value: 76, label: 'High limit' },
];

/** Temperature fits its axis to the lines (`signed`): °F has no zero to read a height from, so starting at 0 would flatten it. */
export const Temperature: Story = {
  parameters: { card: { title: 'Indoor Temperature' } },
  args: {
    unit: '°F',
    data: indoorTemperature,
    series: [{ field: 'temperature', name: 'Indoor temperature' }],
    interval: 'hour',
    references: comfortRange,
    signed: true,
    summary: 'Indoor temperature ran between 68\u00a0°F overnight and 73\u00a0°F in the afternoon on both days, inside the 68–76\u00a0°F range.',
  },
  play: async ({ canvas }) => {
    const figure = canvas.getByRole('figure', { name: /inside the 68–76/ });
    await waitFor(() => expect(figure.querySelector('canvas')).not.toBeNull());
  },
};

/**
 * A page that draws its own legend, and a control lined up under the plot: `ownLegend={false}` leaves no room under the
 * axis, and `onPlot` gives the plot's edges as they move, for the control to line up with.
 */
export const LinedUpUnderThePlot: Story = {
  name: 'Lined up under the plot',
  parameters: { card: { title: 'Energy Use' } },
  args: {
    series: highlight,
    ownLegend: false,
    onPlot: fn(),
    summary: `Daily use this period against the previous 30 days, ${percent.format(Math.abs(change))} ${change < 0 ? 'lower' : 'higher'}.`,
  },
  play: async ({ args, canvas }) => {
    const figure = canvas.getByRole('figure', { name: /against the previous 30 days/ });
    await waitFor(() => expect(args.onPlot).toHaveBeenCalled());
    await expect(figure.querySelector('canvas')).not.toBeNull();
  },
};
