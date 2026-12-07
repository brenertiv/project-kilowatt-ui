import { useCallback } from 'react';
import * as am5 from '@amcharts/amcharts5';
import * as am5xy from '@amcharts/amcharts5/xy';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { missingPeriodClicks, periodClicks, rowAtDate } from './missingPeriod';
import { stillBillingCaption, stillBillingDash, stillBillingNote, type StillBilling } from './stillBilling';
import {
  axisUnit,
  bandFill,
  legend,
  referenceLines,
  selectedOpacity,
  seriesColors,
  tooltipNumberFormat,
  type ChartInset,
  type ChartStatus,
  type ReferenceLine,
  type SeriesColor,
} from './theme';

export type { ReferenceLine } from './theme';
import { useChart, type ChartContext } from './useChart';

/** A band of values that means one status, such as a score from 80 to 100 being excellent. */
export type StatusBand = {
  /** Where the band starts, inclusive. */
  from: number;
  /** Where the band ends. */
  to: number;
  /** The intent the line takes inside the band: `success`, `info`, `warning` or `error`. */
  status: ChartStatus;
  /** The band's name, shown in the tooltip after the value: `Excellent`. */
  label: string;
};

/** One line: the data field it plots, its name in the legend and tooltip, and how it takes its color. */
export type LineSeries = SeriesColor & {
  /** The field in each data row that holds this line's values. */
  field: string;
  /** The line's name in the legend and tooltip, in sentence case. */
  name: string;
  /** Draws the line dashed: a variant of another line (a forecast, the previous period), which keeps its hue. Default `false`. */
  dashed?: boolean;
  /** Plots the line on the right value axis, in `rightUnit`: the second unit of a two-unit chart. Default `false`. */
  right?: boolean;
  /** The UTC timestamp from which the line's values are projected rather than measured: from there on it's drawn dashed in the same hue, and its tooltip says "projected". Default none. */
  projectedFrom?: number;
  /** What the tooltip says about the stretch from `projectedFrom`, where it's provisional rather than projected. A month still being billed is the chart's `stillBilling`, not this. Default `'projected'`. */
  projectedNote?: string;
  /** Marks points with a dot: `'last'` for the latest reading, `'all'` for sparse data where each point matters. Default none. */
  markers?: 'last' | 'all';
  /** Colors the line by status instead of by series, band by band, and names the band in the tooltip: a score read against excellent, fair and poor. A chart with bands has no other colored line. Default none. */
  bands?: StatusBand[];
};

/** A stretch of time to mark on the plot, such as the window a finding is about: a band in `action.hover` with its name. */
export type TimeRange = {
  /** Where the band starts, as a UTC timestamp on the date axis. */
  from: number;
  /** Where the band ends, as a UTC timestamp on the date axis. */
  to: number;
  /** What the band marks, written inside it at the top: `Possible leak`. Say it in the chart's `summary` too. */
  label: string;
  /** Marks the stretch the page shows (the months in view, of a longer series) as a tint of the first series' color with no edges, in place of a named span's hatching, so the two read apart where they overlap. Default `false`. */
  selected?: boolean;
};

export type LineChartProps = {
  /** The rows to plot, oldest first, each with a UTC timestamp in `dateField` and a number per series. Keep it stable (a constant or `useMemo`): the chart is rebuilt when it changes. */
  data: Record<string, number>[];
  /** The lines, in legend order. Up to six colored lines, plus any `neutral` ones. Keep it stable, like `data`. */
  series: LineSeries[];
  /** The unit of the values, shown above the value axis and in the tooltip: `kWh`, `°F`. The axis sits on the left. */
  unit: string;
  /** The unit of the `right` lines, for a chart with two units: it adds a right value axis with this unit above it, and every line's legend name carries its unit. Default none. */
  rightUnit?: string;
  /** Targets and benchmarks on the value axis in `unit`, each a dashed line labeled with its name and value. Keep it stable, like `data`. Default none. */
  references?: ReferenceLine[];
  /** Stretches of time to mark as bands behind the lines (Rules → Charts: a named span is hatched, behind the gridlines; the stretch in view is a tint, `selected`), each named inside at the top right. Keep it stable, like `data`. Default none. */
  ranges?: TimeRange[];
  /** The trailing months still being billed, oldest first, each named by its UTC timestamp in `dateField`: fewer than nine in ten of the properties in scope have a bill for it (`isStillBilling` from `src/charts/stillBilling`). Every line that isn't `neutral` runs dashed in its own hue from the last month billed in full, a marker on such a month is hollow, and "Still being billed: 9 of 18 properties" is in its tooltip and in a line under the chart. For a monthly chart (`interval="month"`). Keep it stable, like `data`. Default none. */
  stillBilling?: StillBilling[];
  /** One sentence on what the chart shows, with the numbers that matter. It isn't shown: it's the figure's accessible name, the chart's text alternative for screen readers. */
  summary: string;
  /** The field in each row that holds the UTC timestamp. Default `'date'`. */
  dateField?: string;
  /** The time between rows. Default `'day'`. */
  interval?: 'hour' | 'day' | 'month' | 'quarter' | 'year';
  /** Draws each value flat across its whole period, with a riser to the next, instead of sloping from point to point: for a value that holds for the period rather than at a moment in it, such as a month's data coverage. A period with no value is a gap its own width. Default `false`. */
  step?: boolean;
  /** The top of the value axis in `unit`, for a measure with a fixed ceiling: `100` for a score or a percentage. Default none: the axis fits the data. */
  max?: number;
  /** The plot's height in pixels. Default `240`. */
  height?: number;
  /** The padding at the chart's sides and bottom, in theme spacing units (`ChartInset`): `2` (16px) to line up with `CardContent` and the card's title, `1` (8px) for a tighter fit, `0` to run edge to edge. Default `2`. */
  inset?: ChartInset;
  /** Called with a period's row when its place in the plot is clicked and none of the lines has a value in it (the row is in `data` with its date and no series field), so a page can open what explains the gap. Pointer only: offer the same way through as a control or a table row. Keep it stable (`useCallback`). Default none. */
  onMissingClick?: (row: Record<string, number>) => void;
  /** Called with a period's row when its place in the plot is clicked, whether or not it has a value, so a page can open the period (a month's details); the plot takes a hand pointer. Use it in place of `onMissingClick`, whose periods it covers. Pointer only: offer the same way through as a control or a table row. Keep it stable (`useCallback`). Default none. */
  onPeriodClick?: (row: Record<string, number>) => void;
  /** Called with the period's row under the pointer as it moves over the plot, and with none when it leaves, so a page can show that period's figures. Pointer only: the figures must read without it. Keep it stable (`useCallback`). Default none. */
  onHover?: (row: Record<string, number> | undefined) => void;
  /** Draws the legend under the plot where there is more than one line. `false` where the page draws its own legend: no room is then left under the plot's axis, and amCharts' logo (without a license) moves to the top right. Default `true`. */
  ownLegend?: boolean;
  /** Called with the plot's left edge and its right edge's distance from the chart's right, in pixels, whenever they move, so a control under the chart (a range slider) can line up with the plot. Keep it stable (`useCallback`). Default none. */
  onPlot?: (edges: { left: number; right: number }) => void;
  /** Lets values fall below 0: the value axis fits them rather than starting at 0, for a running total that can turn negative (cumulative savings). Default `false`. */
  signed?: boolean;
};

const dash = [4, 4];
const noReferences: ReferenceLine[] = [];
const noRanges: TimeRange[] = [];
const noMonths: StillBilling[] = [];

/** A still-being-billed month's name under the chart, as the date axis writes a month. */
const monthName = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Draws an axis range's own grid and label only when asked: a series range uses the range to mask its strokes, not to mark the axis. */
function quietRange(item: am5.DataItem<am5xy.IAxisDataItem>) {
  item.get('grid')?.set('forceHidden', true);
  item.get('label')?.set('forceHidden', true);
  item.get('tick')?.set('forceHidden', true);
}

/**
 * A line chart of values over time, in Kilowatt's chart theme (Rules → Charts): a reference
 * implementation that Enertiv's app rebuilds. Lines take `chart.series` colors in order, or a
 * fixed `slot`; `neutral` lines (a baseline, the previous period) take `chart.neutral`. The
 * chart sits in a `figure` named by `summary`. Put it in a `Card` under a `CardHeader`.
 * Two units at most: lines marked `right` plot on a second value axis in `rightUnit`.
 * A value that holds for its whole period is drawn flat across it with `step`.
 * Targets are dashed `references`; stretches of time are named `ranges`; a forecast continues its line
 * dashed from `projectedFrom`; a trailing month still being billed is dashed and counted through `stillBilling`;
 * a score takes the intents band by band through `bands`. With `onMissingClick`, a period with no value
 * hands its row back when clicked; with `onPeriodClick` every period does, and `onHover` follows the pointer.
 *
 * @summary A line chart of values over time, themed from the palette, named by a one-line summary for screen readers.
 * @import import { LineChart } from 'src/charts/LineChart';
 */
export function LineChart({
  data,
  series,
  unit,
  rightUnit,
  references = noReferences,
  ranges = noRanges,
  stillBilling = noMonths,
  summary,
  dateField = 'date',
  interval = 'day',
  step = false,
  max,
  height = 240,
  inset = 2,
  onMissingClick,
  onPeriodClick,
  onHover,
  ownLegend = true,
  onPlot,
  signed = false,
}: LineChartProps) {
  const build = useCallback(
    ({ root, colors }: ChartContext) => {
      root.utc = true;
      const chart = root.container.children.push(
        am5xy.XYChart.new(root, { layout: root.verticalLayout, paddingLeft: 0, paddingRight: 0, ...(ownLegend ? {} : { paddingBottom: 0 }) }),
      );
      // A step at an end of the axis (0, or 100% of `max`) keeps its whole width: neither the plot nor the line clips it.
      if (step) chart.plotsContainer.set('maskContent', false);
      const xAxis = chart.xAxes.push(
        am5xy.DateAxis.new(root, {
          // A quarter is three months to amCharts.
          baseInterval: interval === 'quarter' ? { timeUnit: 'month', count: 3 } : { timeUnit: interval, count: 1 },
          // A step spans its period, so a label sits under the middle of its own period, not on its edge (amCharts centers labels there with the minor grid on).
          renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 60, minorGridEnabled: step }),
        }),
      );
      // A label at the plot's left edge would sit half outside the chart, so none is drawn there.
      xAxis.get('renderer').labels.template.set('minPosition', 0.02);
      // One value axis sits on the left; a second unit takes the right.
      const yAxis = chart.yAxes.push(
        am5xy.ValueAxis.new(root, { ...(signed ? {} : { min: 0 }), ...(max !== undefined ? { max, strictMinMax: true } : {}), renderer: am5xy.AxisRendererY.new(root, { opposite: false }) }),
      );
      axisUnit(root, chart, yAxis, unit);
      // The second unit's axis: labels on the right, placed on the left axis's gridlines so the plot keeps one grid.
      const rightAxis = rightUnit
        ? chart.yAxes.push(am5xy.ValueAxis.new(root, { syncWithAxis: yAxis, renderer: am5xy.AxisRendererY.new(root, { opposite: true }) }))
        : undefined;
      rightAxis?.get('renderer').grid.template.set('forceHidden', true);
      if (rightAxis && rightUnit) axisUnit(root, chart, rightAxis, rightUnit);
      if (series.some(({ right }) => right) && !rightAxis) console.warn('A LineChart line is marked `right` but the chart has no `rightUnit`.');
      if (series.some(({ bands }) => bands?.length) && series.filter(({ neutral }) => !neutral).length > 1) {
        console.warn('A LineChart colored by status bands has another colored line; color a chart by series or by status, not both (Rules → Charts).');
      }

      // Targets and benchmarks: dashed lines in text.secondary, labeled at the plot's left edge.
      referenceLines(root, chart, yAxis, references, unit, colors);

      // Marked stretches of time: a band in action.hover behind the lines, its name inside it at the top in text.secondary.
      for (const { from, to, label, selected } of ranges) {
        const item = xAxis.makeDataItem({ value: from, endValue: to });
        xAxis.createAxisRange(item);
        if (selected) {
          // The stretch the page shows: the first series' tint with no edges, so it reads apart from a hatched span it may lie over.
          item.get('axisFill')?.setAll({ fill: colors.series[0], fillOpacity: selectedOpacity, strokeOpacity: 0, visible: true });
        } else bandFill(item, colors);
        item.get('grid')?.set('forceHidden', true);
        item.get('tick')?.set('forceHidden', true);
        // The name sits at the top of the band, against its right edge, so a band that ends at the plot's edge keeps its
        // name inside the plot rather than over the value axis; a name wider than its band runs left over the plot.
        // An inside label hangs from its own foot (amCharts' `inside` rule), so it comes down by its height.
        const name = item.get('label');
        name?.setAll({ text: label, fill: colors.reference, inside: true, location: 1, centerX: am5.p100, paddingRight: 8, paddingTop: 4, rotation: 0 });
        name?.adapters.add('y', () => name.height() - chart.plotContainer.height());
      }

      const last = data.length ? data[data.length - 1][dateField] : 0;
      // The months still being billed, by timestamp, and the first of them.
      const billing = new Map(stillBilling.map((month) => [Number(month.month), month]));
      const billingFrom = billing.size ? Math.min(...billing.keys()) : undefined;
      const strokes = seriesColors(series, colors);
      const Line = step ? am5xy.StepLineSeries : am5xy.LineSeries;
      // The dashed stretch of a line from a row's date through the last row. Points sit mid-interval on a date axis, so a
      // line's stretch starts half an interval early, at the last solid point; a step starts with its own period. It ends
      // past the last row: amCharts' month is a nominal 30 days, and a step fills all 31.
      const dashedFrom = (date: number) => {
        const period = xAxis.baseDuration();
        return xAxis.makeDataItem({ value: step ? date : date - period / 2, endValue: last + period * (step ? 2 : 1) });
      };
      const lines = series.map(({ field, name, dashed, right, neutral, projectedFrom, projectedNote = 'projected', markers, bands = [] }, i) => {
        const lineUnit = right && rightUnit ? rightUnit : unit;
        const line = chart.series.push(
          Line.new(root, {
            // With two units, the legend names each line's unit, so a line isn't tied to its axis by color alone.
            name: rightUnit ? `${name} (${lineUnit})` : name,
            xAxis,
            yAxis: right && rightAxis ? rightAxis : yAxis,
            valueXField: dateField,
            valueYField: field,
            stroke: strokes[i],
            fill: strokes[i],
            // A missing reading breaks the line rather than being bridged, so a gap never reads as data.
            connect: false,
            tooltip: am5.Tooltip.new(root, { labelText: `${name}: {valueY.formatNumber('${tooltipNumberFormat}')} ${lineUnit}` }),
          }),
        );
        // amCharts clips a series to its bounds as it makes it; a step's level at an end of the axis keeps its whole width.
        if (step) line.set('maskContent', false);
        line.strokes.template.setAll({ strokeWidth: 2, ...(dashed ? { strokeDasharray: dash } : {}) });

        // Within a band, the line takes the band's intent: the color shows the status and the tooltip names it.
        const bandOf = (value: number | undefined) => (value === undefined ? undefined : bands.find(({ from, to }) => value >= from && value <= to));
        const statusColor = (value: number | undefined) => {
          const band = bandOf(value);
          return band ? colors.status[band.status] : strokes[i];
        };
        for (const { from, to, status } of bands) {
          const item = (right && rightAxis ? rightAxis : yAxis).makeDataItem({ value: from, endValue: to });
          const range = line.createAxisRange(item) as am5xy.ILineSeriesAxisRange;
          range.strokes?.template.setAll({ stroke: colors.status[status], strokeWidth: 2 });
          quietRange(item);
        }

        // A projection continues the line dashed in its own hue, from the last measured point through the last row.
        if (projectedFrom !== undefined) {
          const item = dashedFrom(projectedFrom);
          const range = line.createAxisRange(item) as am5xy.ILineSeriesAxisRange;
          range.strokes?.template.setAll({ stroke: strokes[i], strokeWidth: 2, strokeDasharray: dash });
          quietRange(item);
        }

        // A month still being billed continues the line dashed the same way, from the last month billed in full. A
        // neutral line (a baseline, the previous period) isn't this period's billing, so it stays as it is.
        const billed = neutral ? undefined : billingFrom;
        if (billed !== undefined) {
          const item = dashedFrom(billed);
          const range = line.createAxisRange(item) as am5xy.ILineSeriesAxisRange;
          range.strokes?.template.setAll({ stroke: strokes[i], strokeWidth: 2, strokeDasharray: stillBillingDash });
          quietRange(item);
        }

        // The tooltip says in words what the dash and the band color show.
        const tooltip = line.get('tooltip');
        tooltip?.label.adapters.add('text', (text) => {
          const context = tooltip.dataItem?.dataContext as Record<string, number> | undefined;
          if (!context || !text) return text;
          const band = bandOf(context[field]);
          const notes = [band?.label, projectedFrom !== undefined && context[dateField] >= projectedFrom ? projectedNote : undefined].filter(Boolean);
          const month = billed === undefined ? undefined : billing.get(context[dateField]);
          return `${notes.length ? `${text} (${notes.join(', ')})` : text}${month ? `\n${stillBillingNote(month)}` : ''}`;
        });

        // A step's level is the period's value across it, so it takes no point markers.
        if (markers && !step) {
          line.bullets.push((bulletRoot, _series, dataItem) => {
            const context = dataItem.dataContext as Record<string, number>;
            if (markers === 'last' && context[dateField] !== last) return undefined;
            // A month still being billed has a hollow dot, so it shows even with no point before it to dash from.
            const hollow = billed !== undefined && billing.has(context[dateField]);
            const color = statusColor(context[field]);
            return am5.Bullet.new(bulletRoot, {
              sprite: am5.Circle.new(bulletRoot, { radius: 4, fill: hollow ? colors.surface : color, stroke: hollow ? color : colors.surface, strokeWidth: 2 }),
            });
          });
        }
        return line;
      });
      const cursor = chart.set('cursor', am5xy.XYCursor.new(root, { behavior: 'none' }));
      // The row whose period is at a place across the plot.
      const rowAt = (across: number) => rowAtDate(data, dateField, xAxis.positionToValue(xAxis.toAxisPosition(across)), xAxis.baseDuration());
      if (onHover) {
        let last: Record<string, number> | undefined;
        const tell = (row: Record<string, number> | undefined) => {
          if (row === last) return;
          last = row;
          onHover(row);
        };
        cursor.events.on('cursormoved', () => {
          const x = cursor.getPrivate('positionX');
          if (x !== undefined) tell(rowAt(x));
        });
        cursor.events.on('cursorhidden', () => tell(undefined));
        chart.plotContainer.events.on('pointerout', () => tell(undefined));
      }
      if (ownLegend && lines.length > 1) chart.children.push(legend(root)).data.setAll(lines);
      if (onPlot) {
        const plot = chart.plotContainer;
        plot.events.on('boundschanged', () => {
          const left = plot.toGlobal({ x: 0, y: 0 }).x;
          onPlot({ left: Math.round(left), right: Math.round(root.width() - left - plot.width()) });
        });
      }
      for (const line of lines) line.data.setAll(data);
      // A period with no value draws no point, so a click is the plot's: the row whose interval is under the pointer.
      if (onPeriodClick) periodClicks(chart, rowAt, onPeriodClick);
      else if (onMissingClick) {
        missingPeriodClicks(chart, rowAt, series.map(({ field }) => field), onMissingClick);
      }
    },
    [data, series, unit, rightUnit, references, ranges, stillBilling, dateField, interval, step, max, onMissingClick, onPeriodClick, onHover, ownLegend, onPlot, signed],
  );
  // Without its own legend, the chart's foot is the axis, so amCharts' logo (shown without a license) moves to the top right.
  const ref = useChart(build, ownLegend ? 'bl' : 'tr');
  const caption = stillBillingCaption(stillBilling, (month) => monthName.format(Number(month)));

  return (
    <Box component="figure" aria-label={summary} sx={{ m: 0, px: inset, pb: ownLegend ? inset : 0 }}>
      <Box ref={ref} sx={{ height }} />
      {caption && (
        <Typography component="figcaption" variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
          {caption}
        </Typography>
      )}
    </Box>
  );
}
