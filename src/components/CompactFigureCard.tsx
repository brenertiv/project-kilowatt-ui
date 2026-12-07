import { Children, type ReactNode } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { TruncatedText } from './TruncatedText';
import { useContentUp } from './contentWidth';
import { CompactFigures } from './SourceFigure';
import { Icon, type IconName } from '../icons';

export type CompactFigureRowProps = {
  /** The row's `CompactFigureCard`s, up to four. */
  children: ReactNode;
};

/**
 * A row of compact figure cards, the page's data runner, up to four: side by side from `sm` of the page's width, where a figure
 * card of the grid would pair or stack (`useCardGrid`), so the row stays one card tall; stacked below it. Four sit in a
 * row from `md` and two by two from `sm`.
 *
 * @summary A page's headline figures in one row.
 * @import import { CompactFigureRow } from 'src/components/CompactFigureCard';
 */
export function CompactFigureRow({ children }: CompactFigureRowProps) {
  const sm = useContentUp('sm');
  const md = useContentUp('md');
  const cards = Children.toArray(children);
  // Four need `md` to sit in one row; from `sm` they pair. Fewer share the row from `sm`.
  const size = !sm ? 12 : cards.length === 4 && !md ? 6 : 12 / cards.length;
  return (
    <Grid container spacing={1}>
      {cards.map((card, i) => (
        <Grid key={i} size={size}>
          {card}
        </Grid>
      ))}
    </Grid>
  );
}

export type CompactFigureCardProps = {
  /** What the figure is, in title case; it truncates on one line, so a title that changes never changes the card's height. */
  title: string;
  /** The figure's dates under the title, a date range and nothing else, so a title can stay the same as they change. Default none. */
  subheader?: string;
  /** The title's icon, in the secondary color. Default none. */
  icon?: IconName;
  /** The figure: `SourceFigure`, `ExplainedFigure` or `PlainFigure`, set in `h4`. */
  children: ReactNode;
};

/**
 * A page's headline figure in the least height: the title as `body2` over the figure, with no header bar. For the row of figures at
 * the top of a page, over the chart, map or treemap they sum up. A card with a chart of its own stays a `Card` with a `CardHeader`.
 *
 * @summary A short card of one headline figure, for the row at the top of a page.
 * @import import { CompactFigureCard } from 'src/components/CompactFigureCard';
 */
export function CompactFigureCard({ title, subheader, icon, children }: CompactFigureCardProps) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, mb: subheader ? 0 : 0.5 }}>
          {icon && <Icon name={icon} color="secondary" fontSize="small" />}
          <Typography variant="body2" component="h2" color="textSecondary" sx={{ minWidth: 0, flex: 1 }}>
            <TruncatedText>{title}</TruncatedText>
          </Typography>
        </Stack>
        {/* The dates in the quietest text, with 8px more over the figure. */}
        {subheader && (
          <Typography variant="caption" component="p" noWrap sx={{ color: 'text.tertiary', mb: 1.5 }}>
            {subheader}
          </Typography>
        )}
        {/* The value in `h4`, so it keeps its unit beside it. */}
        <CompactFigures.Provider value>{children}</CompactFigures.Provider>
      </CardContent>
    </Card>
  );
}
