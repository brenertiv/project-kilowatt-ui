import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import iconBlack from '../assets/enertiv-icon-black.svg';
import iconWhite from '../assets/enertiv-icon-white.svg';

export type EnertivAvatarProps = {
  /** The avatar's width and height in theme spacing units, to match the avatars beside it. Default `4` (32px), as `PersonAvatar`. */
  size?: number;
};

/** The mark fills about two thirds of the circle, as initials do. */
const mark = { display: 'block', width: '95%', height: '95%', flex: 'none' } as const;

/**
 * Enertiv's mark as an avatar, for Enertiv Team where a person's avatar would be (an assignee, an author): black on
 * light and white on dark, on the paper surface with a `divider` edge so the white circle holds its shape on a card.
 * The name beside it is what's read, so the avatar is hidden from screen readers, as `PersonAvatar` is.
 *
 * @summary Enertiv's mark in an avatar, black on light and white on dark, for Enertiv Team.
 * @import import { EnertivAvatar } from 'src/components/EnertivAvatar';
 */
export function EnertivAvatar({ size = 4 }: EnertivAvatarProps) {
  return (
    <Avatar aria-hidden sx={{ width: (t) => t.spacing(size), height: (t) => t.spacing(size), flex: 'none', bgcolor: 'background.paper', border: 1, borderColor: 'divider' }}>
      <Box component="img" src={iconBlack} alt="" sx={(theme) => ({ ...mark, ...theme.applyStyles('dark', { display: 'none' }) })} />
      <Box component="img" src={iconWhite} alt="" sx={(theme) => ({ ...mark, display: 'none', ...theme.applyStyles('dark', { display: 'block' }) })} />
    </Avatar>
  );
}
