import * as am5 from '@amcharts/amcharts5';
import type * as am5xy from '@amcharts/amcharts5/xy';
import am5themes_Animated from '@amcharts/amcharts5/themes/Animated';
import { decomposeColor, rgbToHex } from '@mui/material/styles';
import { createSchemeTheme } from '../mui/theme';
import type { ColorScheme } from '../mui/departures';
import { chartDepartures, type ChartThemeContext } from './departures';
import { heatColors, heatEnd } from './deviation';

/**
 * Kilowatt's amCharts 5 theme (Rules → Charts, Foundations → amCharts departures). amCharts draws
 * on a canvas and doesn't read the MUI theme, so this turns one scheme's palette into amCharts
 * rules. Every rule comes from a `theme` entry in `./departures`: chart code sets no colors of its
 * own, series take `chart.series` in order, and the chart's chrome takes the roles every component uses.
 */

const themes = { light: createSchemeTheme('light'), dark: createSchemeTheme('dark') };

/** A palette color as a solid hex: a translucent one (text.secondary) is blended over the surface, since the canvas has no CSS to blend it. */
function solid(color: string, surface: string): string {
  const fg = decomposeColor(color).values;
  const bg = decomposeColor(surface).values;
  const alpha = fg[3] ?? 1;
  return rgbToHex(`rgb(${[0, 1, 2].map((i) => Math.round(fg[i] * alpha + bg[i] * (1 - alpha))).join(', ')})`);
}

/**
 * The amCharts themes for one color scheme, for `root.setThemes()`, built from the `theme` entries in
 * `./departures` (it also sets the root's number format). `useChart` calls this; call it yourself only
 * for a root that `useChart` doesn't make.
 *
 * @param root - The chart's root.
 * @param scheme - The active color scheme, `light` or `dark`.
 * @param reducedMotion - Leaves out amCharts' animation theme when the user asks for reduced motion. Default `false`.
 */
export function chartThemes(root: am5.Root, scheme: ColorScheme, reducedMotion = false): am5.Theme[] {
  const mui = themes[scheme];
  const card = mui.palette.background.level3;
  const theme = am5.Theme.new(root);
  const context: ChartThemeContext = {
    root,
    theme,
    themes: [theme],
    mui,
    color: (value) => am5.color(solid(value, card)),
    card,
    reducedMotion,
    animated: () => am5themes_Animated.new(root),
  };
  // The theme is the departures' rules and nothing else (Foundations → amCharts departures).
  for (const departure of chartDepartures) departure.apply?.(context);
  return context.themes;
}

/** The palette's chart colors for one scheme, as amCharts colors, for a series that takes a slot rather than the next color in order. */
export function chartColors(scheme: ColorScheme) {
  const { palette } = themes[scheme];
  const card = palette.background.level3;
  const color = (value: string) => am5.color(solid(value, card));
  return {
    series: palette.chart.series.map(color),
    neutral: color(palette.chart.neutral),
    /** The negative part of a positive-and-negative pair (vacant beside leased): `chart.seriesShade`, a shade off the card, as `SegmentedBar` draws its `negative` part. */
    negative: color(palette.chart.seriesShade),
    sequential: palette.chart.sequential.map(color),
    /** The card surface the chart sits on (background.level3), for a mark that shows the surface through it, such as a striped column. */
    surface: color(card),
    /** Range bands (weekends, schedules): action.hover over the card. */
    band: color(palette.action.hover),
    /** A named span's hatching (the time before a meter was connected; `bandFill`): `border.level1` in light, two steps lighter than `hatch`, so it sits behind the data; `text.disabled` in dark, where the border steps are lost on the card. */
    bandHatch: color(scheme === 'dark' ? palette.text.disabled : palette.border.level1),
    /** Target and reference lines, drawn dashed. */
    reference: color(palette.text.secondary),
    /** The hatching of a mark with no value (a heatmap cell with no data): border.level3, the strongest surface border, so it shows in both schemes. */
    hatch: color(palette.border.level3),
    /**
     * A heatmap cell's fill at a strength from 0 to 1 (Rules → Charts → A heatmap cell is an overlay): one
     * end color over the card at that opacity, blended to a solid color for the canvas. `error` and `neutral`
     * for a deviation's worse and better sides, `below` and `above` for a comparison on `chart.diverging`,
     * and `magnitude` (`chart.sequential[3]`) for a value against the range. A strength of 0 is the bare card.
     */
    heat: (() => {
      const { text, error, chart } = palette;
      const end = (value: string) => heatEnd(value, card, text.primary, chart.diverging.contrastText);
      const ends = {
        error: end(error.main),
        neutral: end(chart.neutral),
        below: end(chart.diverging.below),
        above: end(chart.diverging.above),
        magnitude: end(chart.sequential[3]),
      };
      return Object.fromEntries(
        Object.entries(ends).map(([role, heat]) => [role, (strength: number) => am5.color(heatColors(heat, strength).fill)]),
      ) as Record<keyof typeof ends, (strength: number) => am5.Color>;
    })(),
    /**
     * The label color on each data fill: the palette's contrast text (`getContrastText`) for each `chart.series` color, for
     * `chart.neutral` and for `chart.seriesShade`, dark on the light hues and light on the dark ones, for a label drawn on its mark
     * (a treemap or partition rectangle).
     */
    contrast: {
      series: palette.chart.series.map((value) => color(palette.getContrastText(value))),
      neutral: color(palette.getContrastText(palette.chart.neutral)),
      negative: color(palette.getContrastText(palette.chart.seriesShade)),
    },
    /** The intents, for a chart colored by status rather than by series (a score in its bands). Never both in one chart. */
    status: {
      success: color(palette.success.main),
      info: color(palette.info.main),
      warning: color(palette.warning.main),
      error: color(palette.error.main),
    },
  };
}

/** A status a chart can color by: one of the intents. */
export type ChartStatus = keyof ReturnType<typeof chartColors>['status'];

/** How value axes write their numbers: compact, in the viewer's locale (the `compact-axis-numbers` departure). */
export { axisNumberFormat } from './departures';

/** How dates are written, as `Intl.DateTimeFormat` options in the viewer's locale and in UTC, by amCharts time unit (the `date-labels` departure). */
export { dateLabelFormats } from './departures';

/**
 * How tooltips write a value: in full, with grouping and up to two decimals (61,240.5), never compact. The
 * separators are the viewer's (the `number-separators` departure): `,` and `.` here are placeholders, not English.
 * Axes round to compact numbers, so every chart item a pointer can rest on (a line point, a column, a
 * slice) shows its exact value in a tooltip. Use it in a tooltip's text: `{valueY.formatNumber('${tooltipNumberFormat}')}`.
 */
export const tooltipNumberFormat = '#,###.##';

/** The tint of the stretch of time a page shows on its chart (`LineChart`'s `selected` range), and of a slider's range: the series' color at 14%, so a shown stretch reads apart from a hatched named span. */
export const selectedOpacity = 0.14;

/**
 * Fills a date axis's range as a named span (Rules → Charts): thin diagonal lines in `bandHatch` with no tint under it,
 * as a heatmap cell with no data is hatched, behind the axis's gridlines, which amCharts would otherwise draw it over, so
 * the periods stay ruled through it. Every chart that draws a named span takes it from here.
 *
 * @param item - The range's data item, after `createAxisRange`.
 * @param colors - The chart's colors, from `useChart`.
 */
export function bandFill(item: am5.DataItem<am5xy.IDateAxisDataItem>, colors: ReturnType<typeof chartColors>) {
  const fill = item.get('axisFill');
  if (!fill) return;
  // `angle`, not `rotation`: it fits the lines to the tile amCharts repeats, so they run on across its edges.
  fill.setAll({ fill: undefined, fillPattern: am5.LinePattern.new(fill.root, { color: colors.bandHatch, angle: -45, strokeWidth: 1, gap: 8 }), fillOpacity: 1, visible: true });
  fill.toBack();
}

/**
 * A named span's name (`bandFill`), inside the band at the plot's top, against the band's right edge, in `reference`,
 * on a plate of the card surface so the hatching doesn't run through it. Every named span is named this way. It is
 * drawn in the plot, not as the axis's own range label, so it stays at the top however the plot settles, and it
 * follows the band as the axis zooms: a band whose end is past the plot's right edge keeps its name inside the plot,
 * one that ends before the plot's left edge has none, and a name wider than its band runs left over the plot.
 *
 * @param item - The range's data item, after `createAxisRange`.
 * @param chart - The chart the band is drawn in.
 * @param colors - The chart's colors, from `useChart`.
 * @param text - The band's name.
 */
export function bandName(item: am5.DataItem<am5xy.IDateAxisDataItem>, chart: am5xy.XYChart, colors: ReturnType<typeof chartColors>, text: string) {
  item.get('label')?.set('forceHidden', true);
  const axis = item.component as am5xy.DateAxis<am5xy.AxisRenderer> | undefined;
  const end = item.get('endValue');
  if (!text || !axis || end === undefined) return;
  // Inset from the band's top and right edges.
  const name = chart.plotContainer.children.push(
    am5.Label.new(chart.root, { text, fill: colors.reference, y: 4, dx: -4, centerX: am5.p100, paddingTop: 2, paddingRight: 4, paddingBottom: 2, paddingLeft: 4, populateText: false, background: am5.Rectangle.new(chart.root, { fill: colors.surface, fillOpacity: 1 }) }),
  );
  const place = () => {
    const width = chart.plotContainer.width();
    const at = axis.toGlobalPosition(axis.valueToPosition(end));
    name.setAll({ x: Math.min(width, at * width), visible: at > 0 });
  };
  axis.on('start', place);
  axis.on('end', place);
  chart.plotContainer.events.on('boundschanged', place);
  place();
}

/**
 * A chart's padding at its sides and bottom, in theme spacing units, when it sits straight in a `Card`:
 * `2` (16px) by default, in line with `CardContent` and the card's title; `1` (8px) for a tighter fit;
 * `0` to run edge to edge.
 */
export type ChartInset = 0 | 1 | 2;

/** How a series asks for its color: a fixed `slot` for a product meaning, `neutral` for what isn't the focus, `negative` for the other part of a positive-and-negative pair, or none of them for the next free slot. */
export type SeriesColor = {
  /** The `chart.series` slot for a product meaning (`meaningColor` from `src/charts/meanings`), so it's one color on every chart: 0 to 5, or a utility's own slot, 6 to 8 (`utilitySlots`). Default: the next free slot of the six. */
  slot?: number;
  /** Draws it in `chart.neutral`: context, such as a baseline or the previous period, rather than the point. Default `false`. */
  neutral?: boolean;
  /**
   * Marks the negative part of a positive-and-negative pair (Onboarding beside Live, Vacant beside Leased). It's drawn in
   * `chart.seriesShade`, a shade off the card, as `SegmentedBar`'s `negative` part is, and takes no slot, so only the
   * positive part, in slot 0 or 1, reads as data (Rules → Charts). Default `false`.
   */
  negative?: boolean;
};

/** The `chart.series` slots any chart hands out, 0 to 5 (Rules → Charts: six at most). */
export const sharedSlots = 6;
/** Every `chart.series` slot: the six, then the utility-only slots 6 to 8, which a series takes only by asking (`utilitySlots`). */
export const totalSlots = 9;

/**
 * The color for each series, in order (Rules → Charts): `negative` series take `chart.seriesShade`
 * and `neutral` series `chart.neutral`; a series with a `slot` takes that series color; the rest
 * take the free slots in order. Warns
 * past six colored series, where the rules say to group or use a table instead.
 */
export function seriesColors(series: SeriesColor[], colors: ReturnType<typeof chartColors>): am5.Color[] {
  return seriesSlots(series).map((slot) => (slot === 'negative' ? colors.negative : slot === 'neutral' ? colors.neutral : colors.series[slot]));
}

/**
 * The `chart.series` slot each series takes, or `'neutral'` or `'negative'`, by the rules `seriesColors` follows: for
 * HTML beside a chart (a swatch) that repeats a series' color from the palette.
 */
export function seriesSlots(series: SeriesColor[], count = sharedSlots): (number | 'neutral' | 'negative')[] {
  const taken = new Set(series.flatMap(({ slot, neutral, negative }) => (neutral || negative || slot === undefined ? [] : [slot])));
  const free = Array.from({ length: count }, (_, slot) => slot).filter((slot) => !taken.has(slot));
  const colored = series.filter(({ neutral, negative }) => !neutral && !negative).length;
  if (colored > count) {
    console.warn(`A chart has ${colored} colored series; past ${count}, group the smallest or show a table (Rules → Charts).`);
  }
  // A slot asked for is kept, a utility's own (6 to 8) among them; the rest take the six in turn.
  return series.map(({ slot, neutral, negative }) => (negative ? 'negative' : neutral ? 'neutral' : slot !== undefined && slot < totalSlots ? slot : (free.shift() ?? 0) % count));
}

/** A legend below the plot that wraps into up to three columns, so six series don't squeeze the plot. */
export function legend(root: am5.Root): am5.Legend {
  return am5.Legend.new(root, {
    width: am5.p100,
    paddingTop: 8,
    layout: am5.GridLayout.new(root, { maxColumns: 3 }),
  });
}

/** Each chart's row of unit labels, above the plot, made by the first `axisUnit` call. */
const unitRows = new WeakMap<am5xy.XYChart, am5.Container>();

/**
 * The unit of one value axis, as a small label above it, read horizontally, so every number on the axis
 * sits next to its unit (Rules → Charts → Units). The label is aligned with the axis's numbers against the plot,
 * right-aligned on a left axis and left-aligned on a right one, and follows it if the chart resizes; an axis narrower than its unit widens to fit it. Call it once per value axis, after
 * pushing the axis to `chart.yAxes`. Two units at most; past two, split the chart.
 *
 * @param root - The chart's root.
 * @param chart - The XY chart the axis belongs to.
 * @param axis - The value axis the unit labels.
 * @param unit - The unit, as people write it: `kWh`, `kW`, `°F`, `USD`.
 */
export function axisUnit(root: am5.Root, chart: am5xy.XYChart, axis: am5xy.Axis<am5xy.AxisRenderer>, unit: string): am5.Label {
  let row = unitRows.get(chart);
  if (!row) {
    row = chart.children.unshift(am5.Container.new(root, { width: am5.p100, paddingBottom: 12 }));
    unitRows.set(chart, row);
  }
  const label = row.children.push(am5.Label.new(root, { text: unit, paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 }));
  const place = () => {
    // An axis's numbers sit flush against the plot, 8px from it (the `value-axis-labels` departure): a left
    // axis's end there and a right axis's start there, so the unit takes the same inner edge.
    const right = axis.parent === chart.rightAxesContainer;
    const first = axis.get('renderer').labels.values[0];
    const inset = (right ? first?.get('paddingLeft') : first?.get('paddingRight')) ?? 0;
    // A unit wider than the axis's numbers ("kWh" over "60K") widens the axis, so it isn't cut off at the chart's edge.
    const needed = Math.ceil(inset + label.width());
    if ((axis.get('minWidth') ?? 0) < needed) axis.set('minWidth', needed);
    const plotStart = chart.leftAxesContainer.width();
    label.set('x', right ? plotStart + chart.plotContainer.width() + inset : plotStart - inset - label.width());
  };
  chart.leftAxesContainer.events.on('boundschanged', place);
  axis.events.on('boundschanged', place);
  chart.plotContainer.events.on('boundschanged', place);
  label.events.on('boundschanged', place);
  return label;
}

/** A target or benchmark the values are read against, drawn as a dashed line across the plot. */
export type ReferenceLine = {
  /** The value on the value axis. */
  value: number;
  /** What the line is, in sentence case: `Portfolio benchmark`. Its full value and unit follow it on the chart. */
  label: string;
  /** Sets the label under its line instead of above it, where the data runs just above the line. Default `false`. */
  labelBelow?: boolean;
};

/**
 * Draws targets and benchmarks on a value axis (the `reference-lines` departure): each a dashed line in
 * the reference color across the plot, labeled "Name: value unit" at the plot's left edge, above its line
 * (or below, with `labelBelow`), on a plate of the card surface. The labels sit over the series, so no line
 * runs through the text, at the left, where the oldest data is, so they never cover the latest values.
 * With `onLine`, each label is amCharts' own axis-range label instead: centered on its line at the plot's
 * edge beside the value axis, on a plate of the range-band color, moved with the line by amCharts.
 *
 * @param root - The chart's root.
 * @param chart - The XY chart the axis belongs to.
 * @param axis - The value axis the lines sit on.
 * @param references - The lines to draw.
 * @param unit - The axis's unit, written after each value.
 * @param colors - The chart colors from `useChart`.
 * @param onLine - Uses the axis range's own label, centered on its line beside the value axis on a plate of the range-band color, instead of a label at the plot's left edge. Default `false`.
 */
export function referenceLines(
  root: am5.Root,
  chart: am5xy.XYChart,
  axis: am5xy.ValueAxis<am5xy.AxisRenderer>,
  references: ReferenceLine[],
  unit: string,
  colors: ReturnType<typeof chartColors>,
  onLine = false,
) {
  for (const { value, label, labelBelow } of references) {
    const item = axis.makeDataItem({ value });
    axis.createAxisRange(item);
    const grid = item.get('grid');
    // forceHidden: false, since a chart that hides its axis's own grid (a sparkline) still shows its references.
    grid?.setAll({ forceHidden: false, stroke: colors.reference, strokeOpacity: 1, strokeDasharray: [4, 4], location: 0 });
    const text = `${label}: ${root.numberFormatter.format(value, tooltipNumberFormat)} ${unit}`;
    if (onLine) {
      // amCharts' own label for the range: inside the plot beside the axis, centered on the line, and moved with it.
      item.get('label')?.setAll({
        text,
        inside: true,
        location: 0,
        // Aligned to the axis, so the label runs into the plot from whichever side the axis is on. amCharts' own
        // rule for inside labels keys on a tag the label gets only when it's made inside, so the anchor is set here.
        centerX: (axis.get('renderer') as am5xy.AxisRendererY).get('opposite') ? am5.p100 : 0,
        centerY: am5.p50,
        fill: colors.reference,
        paddingTop: 2,
        paddingBottom: 2,
        paddingLeft: 8,
        paddingRight: 8,
        background: am5.Rectangle.new(root, { fill: colors.band, fillOpacity: 1 }),
      });
      continue;
    }
    item.get('label')?.set('forceHidden', true);
    // The label is the plot's own, not the axis range's, so it sits over the series at the left edge whichever side the axis is on.
    const plate = chart.plotContainer.children.push(
      am5.Label.new(root, {
        text,
        fill: colors.reference,
        x: 0,
        centerY: labelBelow ? 0 : am5.p100,
        paddingTop: 2,
        paddingBottom: 2,
        paddingLeft: 4,
        paddingRight: 4,
        background: am5.Rectangle.new(root, { fill: colors.surface, fillOpacity: 1 }),
      }),
    );
    // The label takes its height from the line itself, which amCharts moves on every redraw (zooming, the axis
    // rescaling, its animation), so the two never part. Both sit in the plot's coordinates.
    const follow = () => plate.set('y', grid?.y() ?? 0);
    grid?.on('y', follow);
    follow();
    // When zooming takes the line out of the plot, its label goes too.
    grid?.onPrivate('visible', (visible) => plate.set('visible', visible !== false));
  }
}
