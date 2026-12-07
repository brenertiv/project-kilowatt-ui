import type { ReactNode } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { Icon } from '../icons';
import { CellLine, CellText } from './CellText';
import { PersonAvatar } from './PersonAvatar';

function EntityCell({ lead, detail, children }: { lead: ReactNode; detail?: string; children: ReactNode }) {
  return (
    <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', minWidth: 0, width: '100%' }}>
      {lead}
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <CellLine detail={detail}>{children}</CellLine>
      </Box>
    </Stack>
  );
}

export type PersonCellProps = {
  /** The person's name. */
  name: string;
  /** Their title, after the name in `text.secondary`. Defaults to none. */
  title?: string;
  /** The name as the caller draws it, a `Link` where it opens the person. Defaults to the name as `CellText`. */
  children?: ReactNode;
};

/**
 * A person in a table cell: their 32px round avatar (`PersonAvatar`), their name, and their title after it on the same
 * line, behind a middle dot. Each part is cut and faded past 28ch, with its full text in a tooltip.
 *
 * @summary A person in a table cell: round avatar, name · title, on one line.
 * @import import { PersonCell } from 'src/components/EntityCell';
 */
export function PersonCell({ name, title, children }: PersonCellProps) {
  return (
    <EntityCell lead={<PersonAvatar name={name} />} detail={title}>
      {children ?? <CellText>{name}</CellText>}
    </EntityCell>
  );
}

export type PropertyCellProps = {
  /** The property's name. */
  name: string;
  /** Its address, after the name in `text.secondary`; leave out the street where it is the name. Defaults to none. */
  address?: string;
  /** The URL of its photo. Without one the cell shows the property icon. Defaults to none. */
  photo?: string;
  /** The name as the caller draws it, a `Link` where it opens the property. Defaults to the name as `CellText`. */
  children?: ReactNode;
};

/**
 * A property in a table cell: its 40px square photo at the theme radius (or the property icon on `background.level0`), its name, and its
 * address after it on the same line, behind a middle dot. A person's avatar is round and a property's square.
 *
 * @summary A property in a table cell: square photo, name · address, on one line.
 * @import import { PropertyCell } from 'src/components/EntityCell';
 */
export function PropertyCell({ name, address, photo, children }: PropertyCellProps) {
  return (
    <EntityCell
      lead={
        // Hidden from screen readers: the name beside it is what's read.
        <Avatar aria-hidden variant="rounded" src={photo} alt="" sx={{ flex: 'none', bgcolor: 'background.level0', color: 'text.secondary' }}>
          <Icon name="apartment" />
        </Avatar>
      }
      detail={address}
    >
      {children ?? <CellText>{name}</CellText>}
    </EntityCell>
  );
}
