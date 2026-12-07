import { useCallback } from 'react';
import * as am5 from '@amcharts/amcharts5';
import * as am5xy from '@amcharts/amcharts5/xy';
import Box from '@mui/material/Box';
import { tooltipNumberFormat, type ChartInset } from './theme';
import { useChart, type ChartContext } from './useChart';

/** One row of a mirror chart: a category and its value on each side. */
export type MirrorRow = {
  /** The row's name down the left, and its key, so it's unique: `Electricity`. */
  category: string;
  /** The value drawn to the left of 0, as a positive number. Leave it out where there's no data. Default none. */
  left?: number;
  /** The value drawn to the right of 0, as a positive number. Leave it out where there's no data. Default none. */
  right?: number;
};

export type MirrorChartProps = {
  /** The rows, top to bottom, in the order to read them: largest first, or an order of their own (ages, sizes). Keep it stable (a constant or `useMemo`): the chart is rebuilt when it changes. */
  rows: MirrorRow[];
  /** What the left side is, over its half of the plot and in the tooltips: `Landlord Controlled`. */
  leftName: string;
  /** What the right side is, over its half of the plot and in the tooltips: `Tenant Controlled`. */
  rightName: string;
  /** What the left side says beside 0 where a row has no value on it and the reason isn't missing data, such as a side the filters leave out (`Not in the filter`). Default `No data`. */
  leftEmpty?: string;
  /** What the right side says beside 0 where a row has no value on it, as `leftEmpty`. Default `No data`. */
  rightEmpty?: string;
  /** The unit of both sides' values, at the end of the value axis and in the tooltips: `kBtu`. */
  unit: string;
  /** One sentence on what the chart shows, with the numbers that matter. It isn't shown: it's the figure's accessible name, the chart's text alternative for screen readers. */
  summary: string;
  /** The plot's height in pixels. Default: 36px a row, plus the side names and the axis. */
  height?: number;
  /** The padding at the chart's sides and bottom, in theme spacing units (`ChartInset`): `2` (16px) to line up with `CardContent` and the card's title, `1` (8px) for a tighter fit, `0` to run edge to edge. Default `2`. */
  inset?: ChartInset;
};

/** The room kept past the longest bar, in pixels, for the value written at its end. */
const labelRoom = 40;

/**
 * A mirror chart: two parts of one measure as bars either side of 0, a row per category, in Kilowatt's
 * chart theme (Rules → Charts). It's a reference implementation that Enertiv's app rebuilds, from
 * amCharts' stacked bar chart with negative values. The left side's values are negative only to draw
 * them: the axis, the labels and the tooltips never show the sign. Both sides share one scale, so a
 * bar's length compares across 0; each side is named over its half of the plot. A side with no value
 * says No data. The chart sits in a `figure` named by `summary`. Put it in a `Card` under a `CardHeader`.
 *
 * @summary A mirror chart: two parts of one measure as bars either side of 0, a row per category.
 * @import import { MirrorChart } from 'src/charts/MirrorChart';
 */
export function MirrorChart({ rows, leftName, rightName, unit, summary, leftEmpty = 'No data', rightEmpty = 'No data', height, inset = 2 }: MirrorChartProps) {
  const build = useCallback(
    ({ root, colors }: ChartContext) => {
      const chart = root.container.children.push(
        am5xy.XYChart.new(root, { layout: root.verticalLayout, paddingLeft: 0, paddingRight: 0 }),
      );
      // Rows down the left, first at the top, and the values along the bottom.
      const yAxis = chart.yAxes.push(
        am5xy.CategoryAxis.new(root, {
          categoryField: 'category',
          renderer: am5xy.AxisRendererY.new(root, {
            inversed: true,
            minGridDistance: 16,
            cellStartLocation: 0.15,
            cellEndLocation: 0.85,
          }),
        }),
      );
      const nameWidth = Math.min(160, root.width() * 0.4);
      // Long names truncate at 160px, or at two fifths of a narrow chart; the bars' tooltips name the row in full.
      yAxis.get('renderer').labels.template.setAll({
        oversizedBehavior: 'truncate',
        maxWidth: nameWidth,
        centerX: 0,
        paddingLeft: 0,
      });
      // One scale to the same end on both sides, so 0 is the middle of the plot and lengths compare across it.
      const peak = Math.max(0, ...rows.flatMap(({ left = 0, right = 0 }) => [left, right])) || 1;
      const half = Math.max(labelRoom * 2, (root.width() - nameWidth) / 2);
      const end = (peak * half) / (half - labelRoom);
      const xAxis = chart.xAxes.push(
        am5xy.ValueAxis.new(root, {
          min: -end,
          max: end,
          strictMinMax: true,
          renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 40 }),
        }),
      );
      // The left side's numbers are negative only to draw them, so the sign isn't shown.
      const axisLabels = xAxis.get('renderer').labels.template;
      axisLabels.adapters.add('text', (text) => text?.replace(/[-−]/g, ''));
      // A number at either edge of the plot would sit half outside it, so none is drawn there.
      axisLabels.setAll({ minPosition: 0.03, maxPosition: 0.97 });
      // The unit sits at the value axis's end, under its numbers.
      xAxis.children.push(
        am5.Label.new(root, { text: unit, x: am5.p100, centerX: am5.p100, paddingTop: 4, paddingRight: 0 }),
      );

      const write = (value: number) => `${root.numberFormatter.format(value, tooltipNumberFormat)} ${unit}`;
      const sides = [
        { field: 'left', name: leftName, sign: -1, color: colors.series[0], empty: leftEmpty },
        { field: 'right', name: rightName, sign: 1, color: colors.series[1], empty: rightEmpty },
      ] as const;

      // Each side's name over its half of the plot, marked by a dot in its color: the chart's legend.
      const names = chart.topAxesContainer.children.push(
        am5.Container.new(root, { width: am5.p100, paddingBottom: 4 }),
      );
      sides.forEach(({ name, sign, color }) => {
        const half = names.children.push(
          am5.Container.new(root, { layout: root.horizontalLayout, x: am5.percent(50 + sign * 25), centerX: am5.p50 }),
        );
        half.children.push(am5.Circle.new(root, { radius: 4, fill: color, centerY: am5.p50, y: am5.p50 }));
        half.children.push(
          am5.Label.new(root, {
            text: name,
            paddingTop: 0,
            paddingBottom: 0,
            paddingRight: 0,
            paddingLeft: 8,
            maxWidth: Math.max(80, root.width() * 0.28),
            oversizedBehavior: 'wrap',
          }),
        );
      });

      for (const { field, name, sign, color, empty } of sides) {
        const bars = chart.series.push(
          am5xy.ColumnSeries.new(root, {
            name,
            xAxis,
            yAxis,
            categoryYField: 'category',
            valueXField: 'value',
            clustered: false,
            fill: color,
            stroke: color,
          }),
        );
        // Each bar shows its exact value on hover, since its label and the axis round to compact numbers.
        bars.columns.template.setAll({ height: am5.percent(100), strokeOpacity: 0, tooltipText: '{tip}' });
        // Each value is written at its bar's outer end, and No data beside 0 where a side has none.
        const ends = chart.series.push(
          am5xy.LineSeries.new(root, { xAxis, yAxis, categoryYField: 'category', valueXField: 'end' }),
        );
        ends.strokes.template.set('forceHidden', true);
        ends.bullets.push((bulletRoot, _series, dataItem) =>
          am5.Bullet.new(bulletRoot, {
            sprite: am5.Label.new(bulletRoot, {
              text: (dataItem.dataContext as { label: string }).label,
              centerY: am5.p50,
              centerX: sign < 0 ? am5.p100 : 0,
              paddingLeft: 4,
              paddingRight: 4,
            }),
          }),
        );
        const data = rows.map((row) => {
          const value = row[field];
          return value === undefined
            ? { category: row.category, end: 0, label: empty }
            : {
                category: row.category,
                value: sign * value,
                end: sign * value,
                label: root.numberFormatter.format(value),
                tip: `${name}, ${row.category}: ${write(value)}`,
              };
        });
        bars.data.setAll(data);
        ends.data.setAll(data);
      }
      yAxis.data.setAll(rows);
    },
    [rows, leftName, rightName, unit, leftEmpty, rightEmpty],
  );
  const ref = useChart(build);

  return (
    <Box component="figure" aria-label={summary} sx={{ m: 0, px: inset, pb: inset }}>
      <Box ref={ref} sx={{ height: height ?? rows.length * 36 + 88 }} />
    </Box>
  );
}
