import Avatar from '@mui/material/Avatar';

/** A person's initials: the first letters of the first two words of their name. */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((c) => /\p{L}/u.test(c))
    .slice(0, 2)
    .join('')
    .toUpperCase();

export type PersonAvatarProps = {
  /** The person's name, shown beside the avatar as text. */
  name: string;
};

/**
 * A person's initials in MUI's `Avatar`, beside their name in a table cell or list row. One neutral color for everyone
 * (the `avatar-contrast` departure): a color per person would be a color with no meaning. The name beside it is what's
 * read, so the avatar is hidden from screen readers.
 *
 * @summary A person's initials in a small avatar, beside their name.
 * @import import { PersonAvatar } from 'src/components/PersonAvatar';
 */
export function PersonAvatar({ name }: PersonAvatarProps) {
  return (
    <Avatar aria-hidden sx={{ width: (t) => t.spacing(4), height: (t) => t.spacing(4), typography: 'caption', flex: 'none' }}>
      {initialsOf(name)}
    </Avatar>
  );
}
