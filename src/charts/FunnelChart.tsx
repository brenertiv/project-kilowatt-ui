import { useCallback } from 'react';
import * as am5percent from '@amcharts/amcharts5/percent';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tooltipNumberFormat, type ChartInset } from './theme';
import { useChart, type ChartContext } from './useChart';

/** One step of a funnel. */
export type FunnelStep = {
  /** The step's name: `Invited`. */
  label: string;
  /** How many reached it; at most the step before. */
  value: number;
};

export type FunnelChartProps = {
  /** The steps, first to last, each at most the one before. Keep it stable (a constant or `useMemo`): the chart is rebuilt when it changes. */
  steps: FunnelStep[];
  /** What one unit is, in the tooltip after each count: `contacts`. */
  unit: string;
  /** One sentence on what the chart shows, with the numbers that matter: the accessible name of the `figure` around the chart, for screen readers, not shown on screen. */
  summary: string;
  /** The funnel's height in pixels, without the steps' names and counts under it. Default `120`. */
  height?: number;
  /** The padding at the chart's sides and bottom, in theme spacing units (`ChartInset`): `2` (16px) to line up with `CardContent` and the card's title, `1` (8px) for a tighter fit, `0` to run edge to edge. Default `2`. */
  inset?: ChartInset;
};

const whole = new Intl.NumberFormat();
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 });

/** A step's share of the first, or a dash where nothing entered the funnel. */
const shareOf = (value: number, first: number) => (first ? percent.format(value / first) : '–');

/**
 * A horizontal funnel in Kilowatt's chart theme (Rules → Charts): a reference implementation that Enertiv's app
 * rebuilds. The steps a set of things passes through run left to right, each slice as tall as its count against the
 * first, with a faint band to the next. Every slice takes the first `chart.series` color, since the steps are one thing
 * narrowing rather than parts of a whole. The canvas draws no labels: each step's count, its share of the first and its
 * name sit under its slice as page text, in the order screen readers hear them. The chart sits in a `figure` named by
 * `summary`. Put it in a `Card` under a `CardHeader`.
 *
 * @summary A horizontal funnel: how many of a set reach each step of a process, with counts and shares as text.
 * @import import { FunnelChart } from 'src/charts/FunnelChart';
 */
export function FunnelChart({ steps, unit, summary, height = 120, inset = 2 }: FunnelChartProps) {
  const first = steps[0]?.value ?? 0;
  const build = useCallback(
    ({ root, colors }: ChartContext) => {
      const chart = root.container.children.push(am5percent.SlicedChart.new(root, { layout: root.horizontalLayout }));
      const series = chart.series.push(
        am5percent.FunnelSeries.new(root, { orientation: 'horizontal', valueField: 'value', categoryField: 'category', alignLabels: false, ignoreZeroValues: false }),
      );
      // The steps' names and counts are page text under the funnel, so the canvas carries none.
      series.labels.template.set('forceHidden', true);
      series.ticks.template.set('forceHidden', true);
      const fill = colors.series[0];
      series.slices.template.setAll({ fill, strokeOpacity: 0, tooltipText: `{category}: {value.formatNumber('${tooltipNumberFormat}')} ${unit} ({share})` });
      series.links.template.setAll({ fill, fillOpacity: linkOpacity, strokeOpacity: 0 });
      const top = steps[0]?.value ?? 0;
      series.data.setAll(steps.map(({ label, value }) => ({ category: label, value, share: shareOf(value, top) })));
    },
    [steps, unit],
  );
  const ref = useChart(build);
  return (
    <Box component="figure" aria-label={summary} sx={{ m: 0, px: inset, pb: inset }}>
      <Box ref={ref} sx={{ height }} />
      <Box component="ol" sx={{ display: 'grid', gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`, gap: 1, listStyle: 'none', m: 0, mt: 1, p: 0 }}>
        {steps.map((step) => (
          <Box component="li" key={step.label} sx={{ minWidth: 0 }}>
            <Typography variant="h6" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {whole.format(step.value)}{' '}
              <Typography component="span" variant="body2" color="textSecondary">
                {shareOf(step.value, first)}
              </Typography>
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {step.label}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** How faintly the band between two slices is drawn, so the slices read as the steps and the band as the drop between them. */
const linkOpacity = 0.2;
