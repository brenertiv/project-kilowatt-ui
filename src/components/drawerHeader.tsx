import { useEffect, useId, useRef, useState, type ReactNode, type Ref, type RefObject } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Icon, type IconName } from '../icons';

/** What the drawer is about, as a picture: a photo of it, a person's avatar (round), or a company's logo (contained on the paper surface). */
export type DrawerImage = { src: string; alt: string; variant?: 'photo' | 'avatar' | 'logo' };
/** A chip above the name: the drawer's type first, filled, then its qualities, outlined. */
export type DrawerChip = { label: string; color?: 'default' | 'error' | 'warning' | 'success' | 'info' };
/** A name on the orientation line; `onOpen` goes to its own page, where it has one. */
export type DrawerLink = { label: string; onOpen?: () => void };
/** Where the thing is: its property and the object it is on, or the scope it spans with a count ("12 properties"). */
export type DrawerOrientation =
  | { property: DrawerLink; object?: DrawerLink }
  | { scope: { label: string; level: 'portfolio' | 'group' }; count?: string };

/** The chips shown before the rest fold into "+n". */
const shownChips = 3;
/** `ScopePicker`'s icons, so a scope reads the same in both places. */
const scopeIcon = { portfolio: 'location_city', group: 'folder' } as const satisfies Record<string, IconName>;

export type DrawerHeaderProps = {
  /** The thing's name, the largest text in the drawer, on up to three lines. */
  title: ReactNode;
  /** The name's id, for what it names: the drawer's section. */
  titleId?: string;
  /** The name's heading, for the drawer to move focus to as it opens. */
  headingRef?: RefObject<HTMLHeadingElement | null>;
  /** The thing's own image; `icon` stands in where it has none. */
  image?: DrawerImage;
  /** The kind's icon, in the image's place. */
  icon?: IconName;
  /** The type first, then the qualities; three show, the rest fold into "+n". */
  chips?: DrawerChip[];
  /** A line under the name in the text color: a person's title. */
  lead?: string;
  /** A short line under the name: an address, an email, a scope. */
  line?: string;
  orientation?: DrawerOrientation;
  /** Returns to what was open before in the drawer; the button names it with `backLabel`. */
  onBack?: () => void;
  /** What Back returns to: "Back to {backLabel}". Default "Back". */
  backLabel?: string;
  onPrevious?: () => void;
  onNext?: () => void;
  /** What Previous and Next step through, capitalized: `'Issue'`. */
  stepNoun?: string;
  /** The way through to the thing's own page, outlined in the controls row. */
  viewPage?: { label?: string; onClick: () => void };
  onClose: () => void;
  closeLabel?: string;
  /** What needs attention on the thing (its open alerts and issues), above its chips. */
  notice?: ReactNode;
  /** The line under the header; `false` where tabs follow, whose own line closes the block. Default `true`. */
  divider?: boolean;
};

/** Whether the element's text is cut off, re-measured as it resizes; `given` is a ref to measure in place of its own. */
function useCut<T extends HTMLElement>(dependency: unknown, given?: RefObject<T | null>) {
  const own = useRef<T | null>(null);
  const ref = given ?? own;
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () =>
      setCut(element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [dependency, ref]);
  return { ref, cut };
}

/** A name on the orientation line: one line, at most half of it, the full name in a tooltip while it is cut. */
function OrientationName({ label, onOpen }: DrawerLink) {
  const { ref, cut } = useCut<HTMLElement>(label);
  const half = { flex: '0 1 auto', minWidth: 0, maxWidth: '50%' };
  return (
    <Tooltip title={cut ? label : ''}>
      {onOpen ? (
        <Link
          ref={ref as Ref<HTMLButtonElement>}
          component="button"
          type="button"
          variant="caption"
          noWrap
          onClick={onOpen}
          sx={{ ...half, textAlign: 'start' }}
        >
          {label}
        </Link>
      ) : (
        <Typography
          ref={ref as Ref<HTMLSpanElement>}
          variant="caption"
          color="textSecondary"
          noWrap
          tabIndex={cut ? 0 : undefined}
          sx={half}
        >
          {label}
        </Typography>
      )}
    </Tooltip>
  );
}

function Orientation({ orientation }: { orientation: DrawerOrientation }) {
  const separator = (mark: string) => (
    <Typography variant="caption" color="textSecondary" aria-hidden sx={{ flexShrink: 0 }}>
      {mark}
    </Typography>
  );
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, minWidth: 0 }}>
      <Icon
        name={'property' in orientation ? 'location_on' : scopeIcon[orientation.scope.level]}
        fontSize="small"
        sx={{ color: 'text.secondary', flexShrink: 0 }}
      />
      {'property' in orientation ? (
        <>
          <OrientationName {...orientation.property} />
          {orientation.object && (
            <>
              {separator('/')}
              <OrientationName {...orientation.object} />
            </>
          )}
        </>
      ) : (
        <>
          <OrientationName label={orientation.scope.label} />
          {orientation.count && (
            <>
              {separator('·')}
              <Typography variant="caption" color="textSecondary" noWrap sx={{ flexShrink: 0 }}>
                {orientation.count}
              </Typography>
            </>
          )}
        </>
      )}
    </Stack>
  );
}

/** The thing's name: up to three lines, then an ellipsis, the whole name in a tooltip while it is cut. */
function Name({ title, titleId, headingRef }: Pick<DrawerHeaderProps, 'title' | 'titleId' | 'headingRef'>) {
  const { ref, cut } = useCut<HTMLHeadingElement>(title, headingRef);
  return (
    <Tooltip title={cut ? title : ''}>
      <Typography
        id={titleId}
        ref={ref}
        tabIndex={-1}
        variant="h4"
        component="h2"
        sx={{
          outline: 'none',
          overflowWrap: 'anywhere',
          display: '-webkit-box',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: 3,
          overflow: 'hidden',
        }}
      >
        {title}
      </Typography>
    </Tooltip>
  );
}

/** A drawer control: an icon button named with its tooltip's words. */
function Control({ label, icon, onClick }: { label: string; icon: IconName; onClick?: () => void }) {
  return (
    <Tooltip title={label}>
      {/* A disabled button fires no events, so the tooltip wraps it (MUI → Tooltip → Disabled elements). */}
      <span>
        <IconButton aria-label={label} onClick={onClick} disabled={!onClick}>
          <Icon name={icon} />
        </IconButton>
      </span>
    </Tooltip>
  );
}

/**
 * The one header every drawer shares, `DrawerSurface`'s and `RecordDrawer`'s. Top to bottom, on the drawer's own
 * surface: the controls (Back, or Previous and Next; then View Page and Close); what needs attention; the chips, type
 * first; the thing's image or its kind's icon beside its name, a lead and a short line; and the orientation line.
 */
function DrawerHeader({
  title,
  titleId,
  headingRef,
  image,
  icon,
  chips = [],
  lead,
  line,
  orientation,
  onBack,
  backLabel,
  onPrevious,
  onNext,
  stepNoun = 'Item',
  viewPage,
  onClose,
  closeLabel = 'Close',
  notice,
  divider = true,
}: DrawerHeaderProps) {
  const stepped = !onBack && Boolean(onPrevious || onNext);
  const shown = chips.slice(0, shownChips);
  const folded = chips.slice(shownChips);
  return (
    <Box sx={divider ? { borderBottom: 1, borderColor: 'divider' } : undefined}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 1 }}>
        <Stack direction="row" sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
          {onBack && (
            <Button
              startIcon={<Icon name="arrow_back" />}
              onClick={onBack}
              sx={{ textAlign: 'start', overflowWrap: 'anywhere', minWidth: 0 }}
            >
              {backLabel ? `Back to ${backLabel}` : 'Back'}
            </Button>
          )}
          {stepped && (
            <>
              <Control label={`Previous ${stepNoun}`} icon="chevron_left" onClick={onPrevious} />
              <Control label={`Next ${stepNoun}`} icon="chevron_right" onClick={onNext} />
            </>
          )}
        </Stack>
        {viewPage && (
          <Button variant="outlined" onClick={viewPage.onClick} sx={{ flexShrink: 0 }}>
            {viewPage.label ?? 'View Page'}
          </Button>
        )}
        <Tooltip title={closeLabel}>
          <IconButton aria-label={closeLabel} onClick={onClose}>
            <Icon name="close" />
          </IconButton>
        </Tooltip>
      </Stack>
      {notice && <Stack sx={{ gap: 1, px: 2, pt: 0.5, '&:empty': { display: 'none' } }}>{notice}</Stack>}
      <Stack sx={{ gap: 1, px: 2, py: 1.5 }}>
        <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1.5, minWidth: 0 }}>
          {(image || icon) && (
            <Avatar
              variant={image?.variant === 'avatar' ? 'circular' : 'rounded'}
              src={image?.src}
              alt={image?.alt ?? ''}
              sx={{
                width: (t) => t.spacing(6),
                height: (t) => t.spacing(6),
                flexShrink: 0,
                color: 'text.secondary',
                ...(image?.variant === 'logo'
                  ? {
                      bgcolor: 'background.paper',
                      border: 1,
                      borderColor: 'divider',
                      '& img': { objectFit: 'contain', p: 0.5 },
                    }
                  : { bgcolor: 'background.level0' }),
              }}
            >
              {icon && <Icon name={icon} />}
            </Avatar>
          )}
          <Stack sx={{ minWidth: 0, flex: 1, gap: 0.5 }}>
            {chips.length > 0 && (
              // One row: the type keeps its width, the qualities shrink before anything wraps.
              <Stack direction="row" sx={{ gap: 0.5, minWidth: 0, mb: 0.5 }}>
                {shown.map((chip, at) => (
                  <Chip
                    key={chip.label}
                    variant={at === 0 ? 'filled' : 'outlined'}
                    color={chip.color ?? 'default'}
                    label={chip.label}
                    sx={{ flexShrink: at === 0 ? 0 : 1, minWidth: 0 }}
                  />
                ))}
                {folded.length > 0 && (
                  <Tooltip title={folded.map((chip) => chip.label).join(', ')}>
                    {/* Focusable for its tooltip, and named for the chips it holds, read as one thing. */}
                    <Chip
                      variant="outlined"
                      tabIndex={0}
                      role="img"
                      label={`+${folded.length}`}
                      aria-label={`${folded.length} more: ${folded.map((chip) => chip.label).join(', ')}`}
                      sx={{ flexShrink: 0 }}
                    />
                  </Tooltip>
                )}
              </Stack>
            )}
            <Name title={title} titleId={titleId} headingRef={headingRef} />
            {lead && (
              <Typography variant="body2" component="p" sx={{ overflowWrap: 'anywhere' }}>
                {lead}
              </Typography>
            )}
            {line && (
              <Typography variant="caption" component="p" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
                {line}
              </Typography>
            )}
          </Stack>
        </Stack>
        {orientation && <Orientation orientation={orientation} />}
      </Stack>
    </Box>
  );
}

/** A drawer's two tabs: Details, the thing's state, and Activity, its history. */
export type DrawerTab = 'details' | 'activity';

export type DrawerTabsProps = {
  value: DrawerTab;
  onChange: (tab: DrawerTab) => void;
  /** How many entries Activity holds, after its name; none shown at zero. Default `0`. */
  activityCount?: number;
  /** The one button at the row's right: a record's Edit. Default none. */
  action?: ReactNode;
  /** The tab panel's id, for `aria-controls`. */
  panelId?: string;
  /** The tabs' id prefix: each tab is `{idBase}-{tab}`, for the panel's `aria-labelledby`. */
  idBase?: string;
};

/** Details and Activity under a drawer's header, with the drawer's one action (a record's Edit) at the row's right. */
function DrawerTabs({ value, onChange, activityCount = 0, action, panelId, idBase }: DrawerTabsProps) {
  const own = useId();
  const base = idBase ?? own;
  return (
    <>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, px: 2, minWidth: 0 }}>
        <Tabs
          value={value}
          onChange={(_, tab: DrawerTab) => onChange(tab)}
          aria-label="Sections"
          sx={{ flex: 1, minWidth: 0 }}
        >
          <Tab value="details" label="Details" id={`${base}-details`} aria-controls={panelId} />
          <Tab
            value="activity"
            label={activityCount > 0 ? `Activity · ${new Intl.NumberFormat().format(activityCount)}` : 'Activity'}
            id={`${base}-activity`}
            aria-controls={panelId}
          />
        </Tabs>
        {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
      </Stack>
      <Divider />
    </>
  );
}

export { DrawerHeader, DrawerTabs };
