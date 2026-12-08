import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';

export type HintProps = {
  /** What the term means, in one sentence. It describes the term rather than naming it; more than a sentence belongs in a figure's explanation. */
  title: string;
  /** The term, as the page shows it. */
  children: ReactNode;
};

/**
 * A term on screen that says what it means in a `Tooltip` of one sentence. The term is underlined dotted and takes
 * keyboard focus, so the tooltip opens on hover and on focus, and the sentence is the term's description
 * (`describeChild`), so the term keeps its own name. Use it on a term the reader may not know (Before Enertiv, Data
 * Sources, EUI) in a figure's label, a legend or a sentence; a column header uses the Data Grid's own `description`.
 *
 * @summary A term with a one-sentence tooltip, underlined dotted and focusable.
 * @import import { Hint } from 'src/components/Hint';
 */
export function Hint({ title, children }: HintProps) {
  return (
    <Tooltip title={title} describeChild>
      <Box component="span" tabIndex={0} sx={{ textDecoration: 'underline dotted', textUnderlineOffset: '0.2em', cursor: 'help' }}>
        {children}
      </Box>
    </Tooltip>
  );
}
