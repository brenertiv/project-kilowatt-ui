import { useCallback } from 'react';
import * as am5 from '@amcharts/amcharts5';
import * as am5xy from '@amcharts/amcharts5/xy';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { missingPeriodClicks } from './missingPeriod';
import { stackOrder } from './stackOrder';
import { stillBillingCaption, stillBillingDash, stillBillingNote, type StillBilling } from './stillBilling';
import { axisUnit, legend, seriesColors, tooltipNumberFormat, type ChartInset, type SeriesColor } from './theme';
import { useChart, type ChartContext } from './useChart';

/** One set of columns: the data field it plots, its name in the legend and tooltip, and how it takes its color. */
export type ColumnSeries = SeriesColor & {
  /** The field in each data row that holds this series' values. */
  field: string;
  /** The series' name in the legend and tooltip, in sentence case. */
  name: string;
  /** Hatches the columns with diagonal stripes of the card surface over the series color: a variant of another series (delivery beside supply), which keeps its hue. Default `false`. */
  striped?: boolean;
};

export type ColumnChartProps = {
  /** The rows to plot, one per category, each with the category's label in `categoryField` and a number per series. Keep it stable (a constant or `useMemo`): the chart is rebuilt when it changes. */
  data: Record<string, string | number>[];
  /** The field in each row that holds the category: its label on the axis, and its key, so it's unique to the row. */
  categoryField: string;
  /** The field that holds the label to show on the axis and in the tooltip, where it differs from the key in `categoryField`: two buildings with one name stay two bars when `categoryField` holds their ids and this their names. Default: `categoryField`. */
  categoryLabelField?: string;
  /** The field that holds a shorter label for the axis alone, where the tooltip's (`categoryLabelField`) is too long for columns close together. Default: `categoryLabelField`. */
  categoryAxisField?: string;
  /** The series, in legend order. Up to six colored series, plus any `neutral` ones. Keep it stable, like `data`. */
  series: ColumnSeries[];
  /** The unit of the values, shown above the value axis and in the tooltip: `kWh`, `USD`. */
  unit: string;
  /** One sentence on what the chart shows, with the numbers that matter. It isn't shown: it's the figure's accessible name, the chart's text alternative for screen readers. */
  summary: string;
  /** Stacks the series in one column per category, for parts that add up to a total. The chart orders the stack by color, dark to light across all of it (`stackOrder`): darkest at the bottom of a column and lightest at the left of a `horizontal` bar, reversed in dark. Default `false`, side by side. */
  stacked?: boolean;
  /** Lays the bars out horizontally, categories down the left in `data` order and values along the bottom: a ranking, or categories with long names. Sort `data` largest first for a ranking. Default `false`. */
  horizontal?: boolean;
  /** The trailing months still being billed, oldest first, each named by its label in `categoryField`: fewer than nine in ten of the properties in scope have a bill for it (`isStillBilling` from `src/charts/stillBilling`). Every column of the month is a dashed outline in its series' hue, and "Still being billed: 9 of 18 properties" is in its tooltip and in a line under the chart. Keep it stable, like `data`. Default none. */
  stillBilling?: StillBilling[];
  /** The name of the series that groups the smallest series when there are more than six colored ones. Default `'Other'`. */
  otherLabel?: string;
  /** The plot's height in pixels. Default `240`. */
  height?: number;
  /** The padding at the chart's sides and bottom, in theme spacing units (`ChartInset`): `2` (16px) to line up with `CardContent` and the card's title, `1` (8px) for a tighter fit, `0` to run edge to edge. Default `2`. */
  inset?: ChartInset;
  /** The categories' own unit, where they are steps of a measure (a histogram's `kW`): at the category axis's end, under its labels, and after the category in the tooltip. A vertical chart's labels then keep 64px apart. Default none. */
  categoryUnit?: string;
  /** The top of the value range, for a measure with fixed bounds: `100` for a share. The axis then runs from 0 to it whatever the data (`strictMinMax`). Default: it fits the data. */
  max?: number;
  /** Whole-number ticks on the value axis, for a count of records (work orders, alerts), where half of one means nothing. Default `false`. */
  integerValues?: boolean;
  /** Called with a category's row when one of its columns is clicked, so a page can narrow to the records behind it; the columns take a hand pointer. A grouped chart's row carries the summed `other` field. Pointer only: offer the same way through as a control or a table row. Keep it stable (`useCallback`). Default none. */
  onCategoryClick?: (row: Record<string, string | number>) => void;
  /** Called with a category's row when its place in the plot is clicked and none of the series has a value in it, so a page can open what explains the gap. Pointer only, as `onCategoryClick` is. Keep it stable (`useCallback`). Default none. */
  onMissingClick?: (row: Record<string, string | number>) => void;
};

const noMonths: StillBilling[] = [];

/** The most colored series a chart shows: the number of `chart.series` colors (Rules → Charts). */
const maxSeries = 6;

/**
 * The series to draw, and the rows with an `other` field. Past six colored series, the five with the
 * largest totals keep their own and the rest are summed into one neutral `otherLabel` series.
 */
function grouped(data: ColumnChartProps['data'], series: ColumnSeries[], otherLabel: string) {
  const colored = series.filter(({ neutral }) => !neutral);
  if (colored.length <= maxSeries) return { rows: data, sets: series };
  const total = (field: string) => data.reduce((sum, row) => sum + (Number(row[field]) || 0), 0);
  const kept = new Set([...colored].sort((a, b) => total(b.field) - total(a.field)).slice(0, maxSeries - 1));
  const rest = colored.filter((set) => !kept.has(set));
  const rows = data.map((row) => ({ ...row, other: rest.reduce((sum, { field }) => sum + (Number(row[field]) || 0), 0) }));
  return { rows, sets: [...series.filter((set) => set.neutral || kept.has(set)), { field: 'other', name: otherLabel, neutral: true }] };
}

/**
 * A column chart of values across categories, in Kilowatt's chart theme (Rules → Charts): a
 * reference implementation that Enertiv's app rebuilds. Series take `chart.series` colors in
 * order, or a fixed `slot`; a `striped` series is a variant that keeps its hue. Past six colored
 * series, the smallest are grouped into one neutral series. A `stacked` chart orders each stack dark to
 * light by color, whatever order `series` is in. `horizontal` turns the columns into bars
 * for a ranking. A trailing month still being billed (`stillBilling`) is a dashed outline that says so in its tooltip
 * and under the chart. With `onCategoryClick` a column hands its row back when clicked, and with `onMissingClick` a
 * category with no value does. The chart sits in a `figure` named by `summary`. Put it in a `Card` under a `CardHeader`.
 *
 * @summary A column chart of values across categories, side by side or stacked, themed from the palette.
 * @import import { ColumnChart } from 'src/charts/ColumnChart';
 */
export function ColumnChart({
  data,
  categoryField,
  categoryLabelField = categoryField,
  categoryAxisField = categoryLabelField,
  series,
  unit,
  summary,
  stacked = false,
  horizontal = false,
  stillBilling = noMonths,
  otherLabel = 'Other',
  height = 240,
  inset = 2,
  integerValues = false,
  categoryUnit,
  max,
  onCategoryClick,
  onMissingClick,
}: ColumnChartProps) {
  const build = useCallback(
    ({ root, scheme, colors }: ChartContext) => {
      const chart = root.container.children.push(am5xy.XYChart.new(root, { layout: root.verticalLayout, paddingLeft: 0, paddingRight: 0 }));
      const cells = { cellStartLocation: 0.15, cellEndLocation: 0.85 };
      let categoryAxis: am5xy.CategoryAxis<am5xy.AxisRenderer>;
      let valueAxis: am5xy.ValueAxis<am5xy.AxisRenderer>;
      if (horizontal) {
        // Bars: categories down the left, first row at the top, and the values along the bottom.
        categoryAxis = chart.yAxes.push(
          am5xy.CategoryAxis.new(root, { categoryField, renderer: am5xy.AxisRendererY.new(root, { inversed: true, minGridDistance: 16, ...cells }) }),
        );
        valueAxis = chart.xAxes.push(am5xy.ValueAxis.new(root, { min: 0, ...(max !== undefined && { max, strictMinMax: true }), renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 60 }) }));
        // A number at the plot's right edge would sit half outside the chart, so none is drawn there.
        valueAxis.get('renderer').labels.template.set('maxPosition', 0.97);
        // The unit sits at the value axis's end, under its numbers, as it sits above a vertical one.
        valueAxis.children.push(am5.Label.new(root, { text: unit, x: am5.p100, centerX: am5.p100, paddingTop: 4, paddingRight: 0 }));
        // Long category names (building addresses) truncate at 160px, or at two fifths of a narrow chart so the bars keep the rest; the bar's tooltip names the category in full.
        categoryAxis.get('renderer').labels.template.setAll({ oversizedBehavior: 'truncate', maxWidth: Math.min(160, root.width() * 0.4), centerX: 0, paddingLeft: 0 });
      } else {
        categoryAxis = chart.xAxes.push(
          am5xy.CategoryAxis.new(root, { categoryField, renderer: am5xy.AxisRendererX.new(root, { minGridDistance: categoryUnit ? 64 : 30, ...cells }) }),
        );
        // A chart's one value axis sits on the left.
        valueAxis = chart.yAxes.push(am5xy.ValueAxis.new(root, { min: 0, ...(max !== undefined && { max, strictMinMax: true }), renderer: am5xy.AxisRendererY.new(root, { opposite: false }) }));
        axisUnit(root, chart, valueAxis, unit);
        // Long category names (building addresses) wrap under their column instead of running into the next one.
        categoryAxis.get('renderer').labels.template.setAll({ oversizedBehavior: 'wrap', maxWidth: 88, textAlign: 'center' });
      }
      // The categories' unit sits at the category axis's end, under its labels, as the value axis's unit sits by its numbers.
      if (categoryUnit) categoryAxis.children.push(am5.Label.new(root, { text: categoryUnit, x: am5.p100, centerX: am5.p100, paddingTop: 4, paddingRight: 0 }));
      // A count of records has no halves.
      if (integerValues) valueAxis.set('maxPrecision', 0);
      // The axis and the tooltip show the label, while the category stays keyed by `categoryField`.
      const labeled = categoryLabelField !== categoryField;
      if (categoryAxisField !== categoryField) categoryAxis.get('renderer').labels.template.set('text', `{${categoryAxisField}}`);
      const tooltipCategory = labeled ? categoryLabelField : horizontal ? 'categoryY' : 'categoryX';
      const { rows, sets: drawn } = grouped(data, series, otherLabel);
      const fills = seriesColors(drawn, colors);
      // A month still being billed, by its category label.
      const billing = new Map(stillBilling.map((month) => [String(month.month), month]));
      const billingOf = (target: am5.Graphics) => billing.get(String((target.dataItem?.dataContext as Record<string, string | number> | undefined)?.[categoryField]));
      const draw = ({ field, name, striped }: ColumnSeries, i: number) => {
        const set = chart.series.push(
          am5xy.ColumnSeries.new(root, {
            name,
            xAxis: horizontal ? valueAxis : categoryAxis,
            yAxis: horizontal ? categoryAxis : valueAxis,
            stacked,
            ...(horizontal ? { categoryYField: categoryField, valueXField: field } : { categoryXField: categoryField, valueYField: field }),
            fill: fills[i],
            stroke: fills[i],
            tooltip: am5.Tooltip.new(root, {}),
          }),
        );
        set.columns.template.setAll({
          [horizontal ? 'height' : 'width']: am5.percent(stacked ? 70 : 90),
          strokeOpacity: 0,
          // Each column shows its full value on hover, since the axis rounds to compact numbers.
          tooltipText: `{name}, {${tooltipCategory}}${categoryUnit ? ` ${categoryUnit}` : ''}: {${horizontal ? 'valueX' : 'valueY'}.formatNumber('${tooltipNumberFormat}')} ${unit}`,
        });
        if (onCategoryClick) {
          set.columns.template.set('cursorOverStyle', 'pointer');
          set.columns.template.events.on('click', ({ target }) => {
            const row = target.dataItem?.dataContext as Record<string, string | number> | undefined;
            if (row) onCategoryClick(row);
          });
        }
        if (striped) {
          // The series color with stripes of the card surface over it: the same shape as a solid column, so stacked
          // and side-by-side columns line up, with no outline. (amCharts centers a stroke on the edge, which widens a column.)
          set.columns.template.set('fillPattern', am5.LinePattern.new(root, { color: colors.surface, rotation: 45, strokeWidth: 1, gap: 4 }));
        }
        if (billing.size) {
          // A month still being billed is its columns' outlines, dashed in the series' own hue with no fill, and its
          // tooltip says how many properties are billed so far: the state reads by pattern and in words, not by color.
          const columns = set.columns.template.adapters;
          columns.add('fillOpacity', (value, target) => (billingOf(target) ? 0 : value));
          columns.add('fillPattern', (value, target) => (billingOf(target) ? undefined : value));
          columns.add('strokeOpacity', (value, target) => (billingOf(target) ? 1 : value));
          columns.add('strokeWidth', (value, target) => (billingOf(target) ? 2 : value));
          columns.add('strokeDasharray', (value, target) => (billingOf(target) ? stillBillingDash : value));
          columns.add('tooltipText', (value, target) => {
            const month = billingOf(target);
            return month && value ? `${value}\n${stillBillingNote(month)}` : value;
          });
        }
        return set;
      };
      // A stack runs dark to light across all its colors (darkest at the bottom of a column, lightest at the left of a
      // bar, reversed in dark), so its series are added in that order; the legend keeps the order `series` gives.
      const order = stacked ? stackOrder(fills.map((fill) => fill.toCSSHex()), scheme, horizontal) : drawn.map((_, i) => i);
      const sets: am5xy.ColumnSeries[] = [];
      for (const i of order) sets[i] = draw(drawn[i], i);
      categoryAxis.data.setAll(rows);
      if (sets.length > 1) chart.children.push(legend(root)).data.setAll(sets);
      for (const set of sets) set.data.setAll(rows);
      if (onMissingClick) {
        // A category with no value draws no column, so the click is the plot's: the row under the pointer, along the category axis.
        const rowAt = (across: number, down: number) => rows[categoryAxis.axisPositionToIndex(categoryAxis.toAxisPosition(horizontal ? down : across))];
        missingPeriodClicks(chart, rowAt, drawn.map(({ field }) => field), onMissingClick);
      }
    },
    [data, categoryField, categoryLabelField, categoryAxisField, series, unit, stacked, horizontal, stillBilling, otherLabel, integerValues, categoryUnit, max, onCategoryClick, onMissingClick],
  );
  const ref = useChart(build);
  const caption = stillBillingCaption(stillBilling, String);

  return (
    <Box component="figure" aria-label={summary} sx={{ m: 0, px: inset, pb: inset }}>
      <Box ref={ref} sx={{ height }} />
      {caption && (
        <Typography component="figcaption" variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
          {caption}
        </Typography>
      )}
    </Box>
  );
}
