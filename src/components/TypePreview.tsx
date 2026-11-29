import Box from '@mui/material/Box';
import { previewAspect } from './SchematicPreview';

/** A workspace's type: a dashboard, a report or a plan. */
export type WorkspaceType = 'dashboard' | 'report' | 'plan';

export type TypePreviewProps = {
  /** The workspace's or template's type: it picks what the document holds. */
  type: WorkspaceType;
  /** A blank template: a plus in place of what its type holds. Default `false`. */
  blank?: boolean;
};

const { width: W, height: H } = previewAspect;
const cell = 10;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** The grid: a line every ten units each way, none along the picture's own edges. */
const grid = [...range(W / cell - 1).map((i) => `M${(i + 1) * cell} 0V${H}`), ...range(H / cell - 1).map((i) => `M0 ${(i + 1) * cell}H${W}`)].join('');

/** The page: centered, cut off by the picture's foot, its corner folded. */
const page = { x: 110, y: 14, w: 80, fold: 14 };
const right = page.x + page.w;
const sheet = `M${page.x} ${H + 10}V${page.y + 3}a3 3 0 0 1 3 -3H${right - page.fold}L${right} ${page.y + page.fold}V${H + 10}Z`;
const fold = `M${right - page.fold} ${page.y}V${page.y + page.fold - 3}a3 3 0 0 0 3 3H${right}Z`;
const inset = page.x + 10;
const columns = [14, 24, 19, 33, 28];
const lines = [60, 60, 52, 60, 36];
const steps = [0, 14, 28];

/**
 * The picture at the top of a workspace or template card: a document on thin grid lines, rising from the picture's foot
 * with its corner folded. It holds a title and what its type holds: columns for a dashboard, lines of text for a report,
 * a timeline for a plan, a plus for a blank template. Everything is drawn in the theme's surface, border and text
 * colors, the same for every type; the card's `TypeChip` carries the type's color. It's decorative (`aria-hidden`).
 * 3:1, edge to edge at the top of a card, the shape `SchematicPreview` has.
 *
 * @summary A document on grid lines that shows what a workspace's type holds, for the picture on a workspace or template card.
 * @import import { TypePreview } from 'src/components/TypePreview';
 */
export function TypePreview({ type, blank = false }: TypePreviewProps) {
  let body;
  if (blank) {
    body = <path className="stroke" d={`M${W / 2 - 9} 58H${W / 2 + 9}M${W / 2} 49V67`} />;
  } else if (type === 'dashboard') {
    body = columns.map((h, i) => <rect key={i} className="mark" x={inset + i * 12.5} y={86 - h} width={10} height={h} rx={1} />);
  } else if (type === 'report') {
    body = lines.map((w, i) => <rect key={i} className="mark" x={inset} y={46 + i * 9} width={w} height={3.5} rx={1} />);
  } else {
    body = steps.map((y, i) => (
      <g key={y}>
        {i < steps.length - 1 && <path className="stroke" d={`M${inset + 4} ${54 + y}v6`} />}
        <circle className="mark" cx={inset + 4} cy={50 + y} r={3.5} />
        <rect className="mark" x={inset + 14} y={48.25 + y} width={i === 1 ? 34 : 46} height={3.5} rx={1} />
      </g>
    ));
  }
  return (
    <Box
      component="svg"
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden
      sx={(t) => {
        const { palette } = t.vars ?? t;
        return {
          display: 'block',
          width: '100%',
          aspectRatio: `${W} / ${H}`,
          bgcolor: 'background.level2',
          borderBottom: 1,
          borderColor: 'divider',
          '& .grid': { fill: 'none', stroke: palette.divider, strokeWidth: 0.5, vectorEffect: 'non-scaling-stroke' },
          '& .sheet, & .fold': { stroke: palette.border.level3, strokeWidth: 1, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' },
          '& .sheet': { fill: palette.background.level3 },
          '& .fold': { fill: palette.background.level2 },
          '& .heading': { fill: palette.text.secondary },
          '& .mark': { fill: palette.text.disabled },
          '& .stroke': { fill: 'none', stroke: palette.text.disabled, strokeWidth: 2, strokeLinecap: 'round' },
        };
      }}
    >
      <path className="grid" d={grid} />
      <path className="sheet" d={sheet} />
      <path className="fold" d={fold} />
      <rect className="heading" x={inset} y={28} width={38} height={5} rx={1} />
      {body}
    </Box>
  );
}
