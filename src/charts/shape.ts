/**
 * The corner radius of every chart object, as a multiple of the theme's radius (`sx={{ borderRadius: chartRadius }}`): 0, a
 * hard corner (Brandon, 2026-12-01). amCharts takes it from the `square-marks` departure; a chart drawn in MUI or SVG takes it
 * from here: its bars, tracks, cells, gaps and the swatches that draw them in a legend. Circles by meaning (point markers,
 * legend dots, rings) and what isn't a chart object (a card, a chip, a tooltip, a focus outline) don't.
 */
export const chartRadius = 0;
