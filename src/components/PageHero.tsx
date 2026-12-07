import type { ReactNode } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { TruncatedText } from './TruncatedText';
import { useContentUp } from './contentWidth';
import { CompactFigures } from './SourceFigure';

export type PageHeroLead = {
  /** What the lead measures, in Title Case. It's the page's lead heading, set in `h5` as an `h2`. */
  title: string;
  /** The dates the lead covers, a date range and nothing else. Default none. */
  subheader?: string;
  /** The headline figure: `SourceFigure`, `ExplainedFigure` or `PlainFigure`, in `h2`. Default none: a lead that is a chart alone (a donut with its total in the middle). */
  figure?: ReactNode;
  /** A small chart under the figure, straight in the card with its own inset, such as a donut. Default none. */
  chart?: ReactNode;
};

export type PageHeroFigure = {
  /** What the figure is, in Title Case. */
  title: string;
  /** The figure: `SourceFigure`, `ExplainedFigure` or `PlainFigure`, set in `h4`. */
  children: ReactNode;
};

export type PageHeroProps = {
  /** `stacked`: the lead and its figures side by side (6 + 6), over the visual across the row (12). `split`: the lead with its figures under it in a column (4) beside the visual (8). */
  layout: 'stacked' | 'split';
  /** The page's headline: its title and dates, with a figure, a small chart or both. */
  lead: PageHeroLead;
  /** The lesser figures, two to four, each a ruled card: two by two beside the lead when `stacked`, one under another when `split`. */
  figures: PageHeroFigure[];
  /** The chart or map the figures sum up. */
  visual: ReactNode;
  /** The visual's surface: `plain` for a chart, which sits on the page like the rest of the hero; `outlined` for a map, which needs an edge against the page. Default `plain`. */
  visualSurface?: 'plain' | 'outlined';
};

/** The lead: a plain card with the page's lead heading, its figure and any chart under it. */
function Lead({ title, subheader, figure, chart }: PageHeroLead) {
  return (
    <Card variant="plain">
      <CardHeader
        title={<TruncatedText>{title}</TruncatedText>}
        subheader={subheader && <TruncatedText>{subheader}</TruncatedText>}
        slotProps={{ title: { variant: 'h5', component: 'h2' } }}
      />
      {figure && <CardContent sx={{ pt: 0 }}>{figure}</CardContent>}
      {chart}
    </Card>
  );
}

/** A lesser figure: a ruled card, its title in `body2` over the figure in `h4`. */
function Figure({ title, children }: PageHeroFigure) {
  return (
    <Card variant="ruled">
      <CardContent>
        <Typography variant="body2" component="h3" color="textSecondary" sx={{ mb: 0.5 }}>
          <TruncatedText>{title}</TruncatedText>
        </Typography>
        <CompactFigures.Provider value>{children}</CompactFigures.Provider>
      </CardContent>
    </Card>
  );
}

/**
 * The top of a page: its lead figure, the lesser figures beside it and the chart or map they sum up, with no surfaces
 * or borders, so the page opens on a spacious, clean area. The lead is a plain card and each lesser figure a ruled one
 * (`plain-cards`); a chart sits on a plain card and a map on an outlined one. Two layouts: `stacked` (6 + 6 over 12)
 * and `split` (4 beside 8). Below `md` of the page's width every part takes the row, in order. A page has at most one,
 * near its top; cards under it are outlined, as everywhere else.
 *
 * @summary A page's lead figure, lesser figures and the chart or map they sum up, with no card surfaces.
 * @import import { PageHero } from 'src/components/PageHero';
 */
export function PageHero({ layout, lead, figures, visual, visualSurface = 'plain' }: PageHeroProps) {
  const sm = useContentUp('sm');
  const md = useContentUp('md');
  const visualCard = (
    // The visual grows to fill its card, so a map beside a taller column of figures reaches the column's foot.
    <Card variant={visualSurface} sx={{ height: '100%', display: 'flex', flexDirection: 'column', '& > *': { flexGrow: 1 } }}>
      {visual}
    </Card>
  );

  if (layout === 'split') {
    return (
      <Grid container spacing={1}>
        <Grid size={md ? 4 : 12}>
          <Stack sx={{ gap: 1 }}>
            <Lead {...lead} />
            {figures.map((figure) => (
              <Figure key={figure.title} {...figure} />
            ))}
          </Stack>
        </Grid>
        <Grid size={md ? 8 : 12}>{visualCard}</Grid>
      </Grid>
    );
  }

  return (
    <Grid container spacing={1}>
      <Grid size={md ? 6 : 12}>
        <Lead {...lead} />
      </Grid>
      <Grid container size={md ? 6 : 12} spacing={1} sx={{ alignContent: 'flex-start' }}>
        {figures.map((figure) => (
          <Grid key={figure.title} size={sm ? 6 : 12}>
            <Figure {...figure} />
          </Grid>
        ))}
      </Grid>
      <Grid size={12}>{visualCard}</Grid>
    </Grid>
  );
}
