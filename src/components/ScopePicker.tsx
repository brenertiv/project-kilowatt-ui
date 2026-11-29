import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import Autocomplete from '@mui/material/Autocomplete';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { alpha, useTheme, type Theme } from '@mui/material/styles';
import { Icon, type IconName } from '../icons';
import { useContentUp } from './contentWidth';
import { HeaderLabel } from './HeaderLabel';
import { describeFilter, emptyFilter, filterChips, filterSet, hasCriteria, isFilterActive, matchesCriteria, type ScopeFilter } from './scopeFilterModel';

export type { ScopeFilter } from './scopeFilterModel';

/** A group of properties within the Company's portfolio, such as a region or a fund. */
export type ScopeGroup = {
  /** Identifies the group in a `Scope`. */
  id: string;
  /** The group's name. */
  name: string;
  /** The properties in the group. A property may sit in more than one group. */
  propertyIds: string[];
  /**
   * How many properties the whole group holds, for a group the user can access only part of: `propertyIds` holds the
   * ones they can open, and the count reads "3 of 12 properties". Default none: the count is `propertyIds`' length.
   */
  total?: number;
  /**
   * The group this one sits under, for a sub-group. Two levels at most: the filter's
   * Group field lists the top-level groups and opens a group's sub-groups in a second column. Default none.
   */
  parentId?: string;
};

/** A property the user can choose as the scope. */
export type ScopeProperty = {
  /** Identifies the property in a `Scope`. */
  id: string;
  /** The property's name. */
  name: string;
  /** The city, shown under the name and searched. */
  city?: string;
  /** The street address, searched. */
  address?: string;
  /** A photo of the building, shown in the scope button and the dialog. Without one, both show the property icon. */
  image?: string;
  /** The state, which the filter narrows by. */
  state?: string;
  /** The property type, which the filter narrows by. */
  type?: string;
  /** The floor area in ft², which the filter narrows by. */
  area?: number;
  /** The management company, which the filter narrows by. */
  managementCompany?: string;
  /**
   * A sold or inactive property: listed and chosen like any other, never greyed, with an outlined Inactive chip after
   * its name in the Properties column and in search. Default `false`.
   */
  inactive?: boolean;
};

/**
 * What every section works in: the whole portfolio, one group or one property. No
 * saved portfolio of the user's; a person works within the groups their Admin defined.
 */
export type Scope =
  | { level: 'portfolio' }
  | { level: 'group'; id: string }
  /** `groupId` is the group the property was chosen through, shown as its parent in the path. */
  | { level: 'property'; id: string; groupId?: string };

export type ScopePickerProps = {
  /** The Company's groups the user can access, in order. */
  groups: ScopeGroup[];
  /** The properties the user can access, in order. With one, the picker names it and opens nothing. */
  properties: ScopeProperty[];
  /** The current scope. */
  value: Scope;
  /** Called with the scope the user chose. */
  onChange: (scope: Scope) => void;
  /** The user's recent scopes, newest first, shown above the columns. Default none. */
  recent?: Scope[];
  /**
   * Fixes the scope, for an item that keeps its own properties (a report, a plan): one crumb naming `value`, with a
   * lock in place of the level's icon and no chevron. `type` leads its accessible name ("Report
   * scope"); `reason` says why it's fixed, in the crumb's tooltip. Default none: the scope can change.
   */
  locked?: {
    type: string;
    reason: string;
    /**
     * The owner's actions on the fixed scope, such as changing a report's properties. With it the crumb is a menu
     * button that opens these items; without it the crumb opens nothing. Default none.
     */
    menu?: { label: string; onClick: () => void }[];
  };
  /** The filter the dialog browses with (`emptyFilter` from `src/components/scopeFilterModel` when nothing is set). Default none. */
  filter?: ScopeFilter;
  /** Called with the changed filter. With it, the dialog shows its Filter button. Default none: no filter. */
  onFilterChange?: (filter: ScopeFilter) => void;
  /**
   * The key that opens Properties Scope from anywhere on the page: pressed on its own, outside text
   * fields and open dialogs. A locked or single-property picker has nothing to open, so it ignores the key. Default
   * `'s'`; `false` turns the shortcut off.
   */
  shortcut?: string | false;
  /**
   * How the picker is drawn. `'header'` is the header's button. `'button'` is one outlined button across its
   * container's width, naming the current level, for a form that asks for properties; it is as tall as a small text
   * field and opens the same dialog. Default `'header'`.
   */
  trigger?: 'header' | 'button';
  /**
   * Where the filter's row goes, under the header (AppShell's `headerBelow`). Given,
   * an active filter shows there as its count and one chip per kind instead of as one chip after the button. Default
   * none: the chip after the button.
   */
  filterBar?: HTMLElement | null;
};

const levelIcon = { portfolio: 'location_city', group: 'folder', property: 'apartment' } satisfies Record<Scope['level'], IconName>;

function sameScope(a: Scope, b: Scope) {
  return a.level === b.level && (a.level === 'portfolio' || (b.level !== 'portfolio' && a.id === b.id));
}

function countProperties(count: number) {
  const formatted = new Intl.NumberFormat().format(count);
  return new Intl.PluralRules().select(count) === 'one' ? `${formatted} property` : `${formatted} properties`;
}

/**
 * The scope button's corner radius (8px, the theme radius): concentric with the app frame it sits in, whose 16px less the
 * header's 8px gap on every side is 8px (Rules → Concentric corners), as the floating panel is.
 */
const crumbRadius = 1;

/** The scope button's frame: the control outline at its radius, as on the selects and outlined buttons (`control.border`). */
const crumbFrame = { border: 1, borderColor: 'control.border', borderRadius: crumbRadius } as const;

/** A framed surface naming a scope that opens nothing, for an account with one property. */
function Crumb({ surface, label, children }: { surface: string; label: string; children: ReactNode }) {
  return (
    <Stack
      direction="row"
      role="group"
      aria-label={label}
      sx={{ ...crumbFrame, alignItems: 'stretch', minWidth: 0, bgcolor: surface }}
    >
      {children}
    </Stack>
  );
}

/** The header width, in pixels, below which the scope button's label has no room, so it's the level's icon alone. */
const scopeLabelFloor = 140;

/**
 * The scope button's content: the 32px leading slot, 8px from every edge, then the label. Below `sm` the
 * leading slot (the level's icon or the property's photo) gives its room to the name.
 */
function CrumbContent({ lead, children }: { lead: ReactNode; children: ReactNode }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minWidth: 0 }}>
      <Box sx={{ display: { xs: 'none', sm: 'flex' }, flexShrink: 0 }}>{lead}</Box>
      {children}
    </Stack>
  );
}

/** Whether an element's text is cut off, kept up to date as it resizes (as `TruncatedText` measures). */
function useTruncated(ref: RefObject<HTMLElement | null>, text: string) {
  const [truncated, setTruncated] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setTruncated(element.scrollWidth > element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, text]);
  return truncated;
}

type ScopeButtonProps = {
  type: string;
  name: string;
  /** At property scope, the address under the name. */
  detail?: string;
  /** The portfolio a property was chosen through, in the accessible name. */
  parent?: string;
  lead: ReactNode;
  /** The level's icon alone, where a label has no room. */
  iconOnly: boolean;
  /** Names the level in a tooltip while the name is cut off or gone. Off on touch screens (phones). */
  tooltip: boolean;
  /** Across the header's width (phones); else as wide as its name. */
  fill: boolean;
  expanded: boolean;
  onClick: () => void;
};

/**
 * The scope as one button naming the current level, which opens the Properties Scope
 * dialog: the group's badge and name, or the property's photo, name and address. On the paper surface, outlined, the
 * chevrons at its end. While its name is cut off, or gone with only the icon left, a tooltip names it.
 */
function ScopeButton({ type, name, detail, parent, lead, iconOnly, tooltip, fill, expanded, onClick }: ScopeButtonProps) {
  const nameRef = useRef<HTMLSpanElement>(null);
  const truncated = useTruncated(nameRef, iconOnly ? '' : name);
  return (
    <Tooltip title={tooltip && (iconOnly || truncated) ? `${type} ${name}` : ''}>
      <Button
        color="inherit"
        aria-label={`${type} ${name}${parent ? `, in ${parent}` : ''}. Change Scope`}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        onClick={onClick}
        endIcon={iconOnly ? undefined : <Icon name="expand_all" />}
        sx={{
          ...crumbFrame,
          bgcolor: 'background.paper',
          '&:hover': { bgcolor: 'action.hover' },
          flex: iconOnly ? 'none' : fill ? 1 : '0 1 auto',
          justifyContent: 'space-between',
          minHeight: (theme) => theme.spacing(6),
          py: iconOnly ? 0.5 : detail ? 0.5 : 1,
          pl: iconOnly ? 0.5 : { xs: 1.5, sm: 1 },
          pr: iconOnly ? 0.5 : 1.5,
          minWidth: 0,
          maxWidth: '100%',
          '& .MuiButton-endIcon': { ml: 3, color: 'text.secondary' },
        }}
      >
        {iconOnly ? (
          <Box sx={{ display: 'flex' }}>{lead}</Box>
        ) : (
          <CrumbContent lead={lead}>
            <Stack sx={{ alignItems: 'flex-start', minWidth: '6ch', textAlign: 'left' }}>
              <Typography ref={nameRef} component="span" variant={detail ? 'body2' : 'body1'} color="textPrimary" noWrap sx={{ maxWidth: '100%' }}>
                {name}
              </Typography>
              {detail && (
                <Typography component="span" variant="caption" color="textSecondary" noWrap sx={{ maxWidth: '100%' }}>
                  {detail}
                </Typography>
              )}
            </Stack>
          </CrumbContent>
        )}
      </Button>
    </Tooltip>
  );
}

/** A portfolio's or group's lead: its icon on a filled brand-blue square, the size of a property's photo. */
function LevelBadge({ name }: { name: IconName }) {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: crumbRadius, bgcolor: 'secondary.main', color: 'secondary.contrastText' }}>
      <Icon name={name} />
    </Box>
  );
}

/** The locked crumb's leading slot, 32px like the property's photo, so it is as tall as the scope button. */
function CrumbIcon({ name }: { name: IconName }) {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', width: 32, height: 32 }}>
      <Icon name={name} />
    </Box>
  );
}

/**
 * A crumb's label: its name, truncating, never below about six characters. The level's type is in the crumb's
 * accessible name alone.
 */
function CrumbLabel({ name, nameRef }: { name: string; nameRef?: RefObject<HTMLSpanElement | null> }) {
  return (
    <Stack sx={{ alignItems: 'flex-start', minWidth: '6ch', textAlign: 'left', lineHeight: 'normal' }}>
      <Typography ref={nameRef} component="span" variant="body2" color="textPrimary" noWrap sx={{ maxWidth: '100%', lineHeight: 'inherit' }}>
        {name}
      </Typography>
    </Stack>
  );
}

/** A property's photo, or its icon when it has none. */
function PropertyAvatar({ property }: { property: ScopeProperty }) {
  return (
    <Avatar variant="rounded" src={property.image} alt="" sx={{ width: 32, height: 32, bgcolor: 'background.level0', color: 'text.secondary' }}>
      <Icon name={levelIcon.property} />
    </Avatar>
  );
}

/**
 * The locked state: one crumb drawn as the scope button is, with a lock where the level's icon goes and
 * nothing to open. It's a status, not a control, but focusable, so the keyboard reaches the tooltip's reason.
 */
function LockedCrumb({ type, name, reason, menu }: { type: string; name: string; reason: string; menu?: { label: string; onClick: () => void }[] }) {
  // With a menu, the crumb is a menu button for the owner.
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const opens = Boolean(menu?.length);
  const open = (element: HTMLElement) => opens && setAnchor(element);
  return (
    <>
    {/* `describeChild`: the reason describes the crumb; its name stays the scope. No tooltip over the open menu. */}
    <Tooltip title={anchor ? '' : reason} describeChild>
      <Stack
        direction="row"
        role={opens ? 'button' : 'group'}
        tabIndex={0}
        aria-label={`${type} ${name}, locked`}
        {...(opens
          ? {
              'aria-haspopup': 'menu' as const,
              'aria-expanded': Boolean(anchor),
              'aria-controls': anchor ? menuId : undefined,
              onClick: (event: React.MouseEvent<HTMLElement>) => open(event.currentTarget),
              onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
                if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
                  event.preventDefault();
                  open(event.currentTarget);
                }
              },
            }
          : {})}
        sx={{
          ...(opens ? { cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } } : {}),
          ...crumbFrame,
          alignItems: 'center',
          minWidth: 0,
          width: 'fit-content',
          maxWidth: '100%',
          p: 1,
          pr: 2,
          pl: { xs: 1.5, sm: 1 },
          bgcolor: 'background.level3',
          // Not a ButtonBase, so it draws the theme's focus ring itself (`focus-ring`).
          '&:focus-visible': { outline: '2px solid', outlineColor: 'control.focus', outlineOffset: 2 },
        }}
      >
        <CrumbContent lead={<Box sx={{ color: 'text.secondary', display: 'flex' }}><CrumbIcon name="lock" /></Box>}>
          <CrumbLabel name={name} />
        </CrumbContent>
      </Stack>
    </Tooltip>
    {opens && (
      <Menu id={menuId} anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {menu!.map((item) => (
          <MenuItem
            key={item.label}
            onClick={() => {
              setAnchor(null);
              item.onClick();
            }}
          >
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    )}
    </>
  );
}

/**
 * The scope control for AppShell's `headerStart`. One button: it
 * names the group in scope (or All properties) and opens the Properties Scope dialog; at property scope it names the
 * property with its photo and address, after a back button to the portfolio the property was chosen through. A
 * single-property account shows the property and opens nothing, and `locked` fixes the scope for an item that keeps its
 * own: one crumb with a lock, which is a menu button for the item's owner when `locked.menu` lists actions. In a form,
 * `trigger="button"` draws the picker as one outlined button at a text field's height. Below 140px of header the button
 * is the level's icon alone, named in its tooltip.
 *
 * @summary The global scope as one button, with a dialog to choose a group, filter and pick properties.
 * @import import { ScopePicker } from 'src/components/ScopePicker';
 */
export function ScopePicker({ groups, properties, value, onChange, recent = [], locked, filter, onFilterChange, shortcut = 's', trigger = 'header', filterBar }: ScopePickerProps) {
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  const phone = !useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  // Where the header has no room for a label, the button is its level's icon alone, so the header's buttons are never
  // overlapped.
  const fitsLabel = useContentUp(scopeLabelFloor);

  // The keyboard shortcut: the key on its own, outside text fields and open dialogs, opens Properties
  // Scope. A locked or single-property picker has nothing to open, so the key does nothing there.
  const canOpen = properties.length > 1 && !locked;
  useEffect(() => {
    if (!canOpen || !shortcut) return;
    const key = shortcut.toLowerCase();
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== key || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.closest('[role="dialog"]'))) return;
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canOpen, shortcut]);

  const groupById = new Map(groups.map((group) => [group.id, group]));
  const propertyById = new Map(properties.map((property) => [property.id, property]));

  // At group scope the filter keeps only the picks inside the group, however the group
  // was reached (the Group field, Recent, a link), so picks from elsewhere never leave it showing none of its properties;
  // with none left, the criteria count again.
  const scopeGroupIds = value.level === 'group' ? groups.find((group) => group.id === value.id)?.propertyIds : undefined;
  const outsidePicks = Boolean(scopeGroupIds && filter && filter.selected.some((id) => !scopeGroupIds.includes(id)));
  useEffect(() => {
    if (!outsidePicks || !filter || !onFilterChange || !scopeGroupIds) return;
    onFilterChange({ ...filter, selected: filter.selected.filter((id) => scopeGroupIds.includes(id)) });
  }, [outsidePicks, filter, onFilterChange, scopeGroupIds]);

  const choose = (scope: Scope) => {
    setOpen(false);
    if (!sameScope(scope, value)) onChange(scope);
  };

  if (locked) {
    const name =
      value.level === 'portfolio'
        ? 'All properties'
        : ((value.level === 'group' ? groupById.get(value.id) : propertyById.get(value.id))?.name ?? '');
    return <LockedCrumb type={locked.type} name={name} reason={locked.reason} menu={locked.menu} />;
  }

  if (properties.length === 1) {
    return (
      <Crumb surface="background.level5" label={`Property ${properties[0].name}`}>
        <Box sx={{ p: 1, pl: { xs: 1.5, sm: 1 } }}>
          <CrumbContent lead={<PropertyAvatar property={properties[0]} />}>
            <CrumbLabel name={properties[0].name} />
          </CrumbContent>
        </Box>
      </Crumb>
    );
  }

  const property = value.level === 'property' ? propertyById.get(value.id) : undefined;
  // The portfolio: the group in scope, or the one a property was chosen through; else all properties.
  const parentId = value.level === 'group' ? value.id : value.level === 'property' ? value.groupId : undefined;
  const group = parentId ? groupById.get(parentId) : undefined;
  const groupScope: Scope = group ? { level: 'group', id: group.id } : { level: 'portfolio' };
  const portfolioIcon = group ? levelIcon.group : levelIcon.portfolio;
  // Up a level, from the current scope: a property to its portfolio, a group to all properties. The header's back button
  // takes the first; the phone dialog's first row takes either.
  const up: { scope: Scope; label: string } | undefined = property
    ? { scope: groupScope, label: group ? `Back to ${group.name}` : 'Back to all properties' }
    : group
      ? { scope: { level: 'portfolio' }, label: 'Back to all properties' }
      : undefined;

  // What the scope button and the phone dialog's header name: the current level, its type, and at property scope the
  // portfolio it was chosen through and its address.
  // A group reads Group under its name, as a property reads its address.
  const here = property
    ? { type: 'Property', name: property.name, icon: levelIcon.property, lead: <PropertyAvatar property={property} />, parent: group?.name, detail: [property.address, property.city].filter(Boolean).join(', ') || undefined }
    : { type: 'Portfolio', name: group ? group.name : 'All properties', icon: portfolioIcon, lead: <LevelBadge name={portfolioIcon} />, parent: undefined, detail: group ? 'Group' : undefined };

  const dialog = (
    <ScopeDialog
      open={open}
      fullScreen={phone}
      groups={groups}
      properties={properties}
      value={value}
      recent={recent}
      filter={filter}
      onFilterChange={onFilterChange}
      here={phone ? { icon: here.icon, name: here.name, detail: here.parent ? `${here.type} in ${here.parent}` : here.type } : undefined}
      up={phone ? up : undefined}
      onClose={() => setOpen(false)}
      onChoose={choose}
      onScope={(scope) => {
        if (!sameScope(scope, value)) onChange(scope);
      }}
    />
  );

  // The filter narrows the scope above a property, so the header says so. With no `filterBar`, a chip after the button names what the filter holds and how many of the
  // portfolio's properties it keeps ("Office · TX · 12 of 40"); it opens the dialog, and its delete clears the filter.
  const filterOn = Boolean(onFilterChange && filter && isFilterActive(filter));
  const portfolioIds = group ? group.propertyIds : properties.map((p) => p.id);
  const keptIds = filterOn ? new Set(filterSet(properties, filter!).map((p) => p.id)) : null;
  const keptCount = keptIds ? portfolioIds.filter((id) => keptIds.has(id)).length : portfolioIds.length;
  const filterWords = filterOn ? describeFilter(filter!) : [];
  const filterCount = `${new Intl.NumberFormat().format(keptCount)} of ${plural(portfolioIds.length, 'property')}`;
  const filterRow =
    filterBar && filterOn && onFilterChange && !property
      ? createPortal(
          <ScopeFilterRow
            kept={keptCount}
            total={portfolioIds.length}
            filter={filter!}
            phone={phone}
            onEdit={() => setOpen(true)}
            onFilterChange={onFilterChange}
          />,
          filterBar,
        )
      : null;
  const filterControl =
    onFilterChange && !property && filterOn ? (
        filterBar !== undefined ? null : (
        <Tooltip title={`Filtered to ${filterWords.join(', ')}: ${filterCount}. Edit Filters`}>
          <Chip
            variant="outlined"
            icon={<Icon name="tune" />}
            label={phone ? new Intl.NumberFormat().format(keptCount) : `${filterWords.join(' · ')} · ${filterCount}`}
            aria-label={`Filtered to ${filterWords.join(', ')}, ${filterCount}. Edit Filters`}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            onDelete={() => onFilterChange(emptyFilter)}
            deleteIcon={<Icon name="close" aria-label="Clear Filters" />}
            sx={{ flexShrink: 1, minWidth: 0, maxWidth: (theme) => theme.spacing(48), fontVariantNumeric: 'tabular-nums' }}
          />
        </Tooltip>
        )
    ) : null;
  const withFilter = (picker: ReactNode) =>
    filterControl ? (
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minWidth: 0, height: '100%' }}>
        {picker}
        {filterControl}
      </Stack>
    ) : (
      picker
    );

  // In a form: MUI's outlined button at the field's full width, the level's icon before its name and the chevron at its
  // end, as tall as a small text field (40px, the default) with its 16px text, so it lines up with the fields it sits among.
  if (trigger === 'button') {
    return (
      <>
        <Button
          variant="outlined"
          fullWidth
          startIcon={<Icon name={here.icon} />}
          endIcon={<Icon name="expand_all" />}
          aria-label={`${here.type} ${here.name}${here.parent ? `, in ${here.parent}` : ''}. Change Scope`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          sx={{ justifyContent: 'flex-start', minHeight: (theme) => theme.spacing(5), typography: 'body1', '& .MuiButton-endIcon': { ml: 'auto' } }}
        >
          <Box component="span" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {here.name}
          </Box>
        </Button>
        {dialog}
      </>
    );
  }

  // At property scope, a back button to the portfolio the property was chosen through.
  const backButton = property && up && (
    <Tooltip title={up.label}>
      <IconButton
        aria-label={up.label}
        onClick={() => choose(up.scope)}
        sx={{ ...crumbFrame, flexShrink: 0, alignSelf: 'stretch', width: (theme) => theme.spacing(6), bgcolor: 'background.paper', '&:hover': { bgcolor: 'action.hover' } }}
      >
        <Icon name="arrow_back" />
      </IconButton>
    </Tooltip>
  );
  return (
    <>
      {withFilter(
        <Stack direction="row" sx={{ gap: 1, minWidth: 0, flex: phone ? 1 : '0 1 auto' }}>
          {backButton}
          <ScopeButton
            type={here.type}
            name={here.name}
            detail={here.detail}
            parent={here.parent}
            lead={here.lead}
            iconOnly={!phone && !fitsLabel}
            tooltip={!phone}
            fill={phone}
            expanded={open}
            onClick={() => setOpen(true)}
          />
        </Stack>,
      )}
      {dialog}
      {filterRow}
    </>
  );
}

/**
 * The filter's row under the header. The count comes first and never folds or
 * scrolls ("2 of 14 properties"), then one chip per filter kind: a chip opens the filter view, its delete removes that
 * kind alone. At `md` and up the row is one line and the chips that don't fit fold into "+N", which opens the filter
 * view; on phones the chips scroll sideways under a fade, with Edit Filters fixed at the end.
 */
function ScopeFilterRow({ kept, total, filter, phone, onEdit, onFilterChange }: { kept: number; total: number; filter: ScopeFilter; phone: boolean; onEdit: () => void; onFilterChange: (filter: ScopeFilter) => void }) {
  const chips = filterChips(filter);
  // The chips in the brand-blue tint (secondary at the selected opacity, as TypeChip tints) with brand-blue text, medium weight.
  const chipSx = {
    flexShrink: 0,
    maxWidth: (theme: Theme) => theme.spacing(40),
    bgcolor: (theme: Theme) => alpha(theme.palette.secondary.main, theme.palette.action.selectedOpacity),
    '&.MuiChip-clickable:hover, &.Mui-focusVisible': { bgcolor: (theme: Theme) => alpha(theme.palette.secondary.main, theme.palette.action.selectedOpacity + theme.palette.action.hoverOpacity) },
    color: 'secondary.main',
    fontWeight: 'fontWeightMedium',
    '& .MuiChip-deleteIcon': { color: 'secondary.main' },
  };
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(chips.length);
  const labels = chips.map((chip) => chip.label).join('|');
  // Fits the chips from their measured widths (an invisible copy of the whole row, with a "+N" at its end) to the room
  // the row has, again whenever it resizes.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (phone || !box || !measure) return setShown(chips.length);
    const fit = () => {
      const gap = parseFloat(getComputedStyle(measure).columnGap) || 0;
      const items = Array.from(measure.children) as HTMLElement[];
      const more = items.pop()!;
      const widths = items.map((item) => item.getBoundingClientRect().width);
      const room = box.clientWidth;
      if (widths.reduce((sum, width) => sum + width, 0) + gap * (widths.length - 1) <= room) return setShown(widths.length);
      let used = more.getBoundingClientRect().width;
      let count = 0;
      while (count < widths.length && used + gap + widths[count] <= room) used += gap + widths[count++];
      setShown(count);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [labels, phone, chips.length]);

  const chip = (item: (typeof chips)[number]) => (
    <Chip
      key={item.key}
     
      label={item.label}
      aria-haspopup="dialog"
      onClick={onEdit}
      onDelete={() => onFilterChange(item.clear)}
      deleteIcon={<Icon name="close" aria-label={`Remove ${item.label}`} />}
      sx={chipSx}
    />
  );
  const hidden = chips.length - shown;
  const count = `${new Intl.NumberFormat().format(kept)} of ${new Intl.NumberFormat().format(total)}`;

  return (
    <Stack
      direction="row"
      role="region"
      aria-label="Property Filters"
      sx={{ alignItems: 'center', gap: 1, px: { xs: 2, md: 3 }, pb: 1, minWidth: 0 }}
    >
      <Icon name="tune" fontSize="small" sx={{ color: 'text.secondary', flexShrink: 0 }} />
      <Typography variant="body2" color="textSecondary" noWrap sx={{ flexShrink: 0, fontVariantNumeric: 'tabular-nums' }} aria-label={`${count} properties`}>
        {count}
      </Typography>
      {phone ? (
        <Stack
          direction="row"
          sx={(theme) => ({
            flex: 1,
            minWidth: 0,
            gap: 1,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
            pr: 3,
            maskImage: `linear-gradient(to right, black calc(100% - ${theme.spacing(3)}), transparent)`,
          })}
        >
          {chips.map(chip)}
        </Stack>
      ) : (
        <Box ref={boxRef} sx={{ flex: 1, minWidth: 0, position: 'relative', overflow: 'hidden' }}>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
            {chips.slice(0, shown).map(chip)}
            {hidden > 0 && <Chip variant="outlined" label={`+${hidden}`} aria-label={`${plural(hidden, 'more filter')}. Edit Filters`} aria-haspopup="dialog" onClick={onEdit} sx={{ flexShrink: 0 }} />}
          </Stack>
          <Stack ref={measureRef} direction="row" aria-hidden sx={{ gap: 1, position: 'absolute', top: 0, left: 0, visibility: 'hidden', pointerEvents: 'none' }}>
            {chips.map((item) => <Chip key={item.key} label={item.label} onDelete={() => undefined} deleteIcon={<Icon name="close" />} sx={chipSx} />)}
            <Chip variant="outlined" label={`+${chips.length}`} sx={{ flexShrink: 0 }} />
          </Stack>
        </Box>
      )}
      {/* Clear all alone at the end; the chips and the scope button open the filters. */}
      <Button color="inherit" endIcon={<Icon name="close" />} onClick={() => onFilterChange(emptyFilter)} sx={{ flexShrink: 0, color: 'text.secondary' }}>
        Clear all
      </Button>
    </Stack>
  );
}

type ScopeDialogProps = {
  open: boolean;
  fullScreen: boolean;
  groups: ScopeGroup[];
  properties: ScopeProperty[];
  value: Scope;
  recent: Scope[];
  filter?: ScopeFilter;
  onFilterChange?: (filter: ScopeFilter) => void;
  /** On phones, the current scope the dialog's compact header names. */
  here?: { icon: IconName; name: string; detail: string };
  /** On phones, the level above the current scope, the compact header's Back row. */
  up?: { scope: Scope; label: string };
  onClose: () => void;
  /** Sets the scope and closes the dialog: a property, a recent scope, the way up. */
  onChoose: (scope: Scope) => void;
  /** Sets the scope and keeps the dialog open: a group from the Group field. */
  onScope: (scope: Scope) => void;
};

type Location = { kind: 'State' | 'City'; value: string };
/** How Properties Scope shows the properties, as a table's rows or as cards. */
type PropertiesView = 'list' | 'cards';
type SortKey = 'name' | 'city' | 'type' | 'area';

const collator = new Intl.Collator(undefined, { numeric: true });
const sortValue = (property: ScopeProperty, key: SortKey) => (key === 'area' ? property.area : property[key]);

function plural(count: number, noun: string) {
  const formatted = new Intl.NumberFormat().format(count);
  return new Intl.PluralRules().select(count) === 'one' ? `${formatted} ${noun}` : `${formatted} ${noun.replace(/y$/, 'ie')}s`;
}

/** A whole number of ft² from a field, or open when the field is empty or not a number. */
const parseArea = (text: string) => {
  const value = Number(text.replace(/[^\d.]/g, ''));
  return text.trim() === '' || Number.isNaN(value) ? undefined : Math.round(value);
};

type ScopeFilterViewProps = {
  /** The properties of the portfolio the scope is in (all of them or a group's), in portfolio order. */
  properties: ScopeProperty[];
  value: ScopeFilter;
  onChange: (filter: ScopeFilter) => void;
  /** Phone width: the table drops its Location and Type columns, and each row names them under the property. */
  compact: boolean;
  /** The search's text, which narrows the rows by name, address or city. */
  query: string;
  /** Select mode, with a checkbox per row to pick properties by hand. */
  selecting: boolean;
  /** The control after the count, the Select Properties toggle. */
  countAction?: ReactNode;
  /** Outside select mode, a row opens its property as the scope. */
  onOpen?: (property: ScopeProperty) => void;
  /** The property in scope, marked with its check. */
  currentId?: string;
  /** What the table says when the search keeps no row. */
  noMatch?: ReactNode;
  /** The properties as the table's rows or as a grid of cards. Default `'list'`. */
  view?: PropertiesView;
};

/**
 * The criteria and the properties of the Properties Scope dialog: criteria (location, type, floor area) over a table of the properties
 * the user can access, with a checkbox per row to pick properties by hand. The dialog around it draws the title and
 * the actions. Worded as a filter ("Filtered to").
 */
function ScopeFilterView({ properties, value, onChange, compact, query, selecting, countAction, onOpen, currentId, noMatch, view = 'list' }: ScopeFilterViewProps) {
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>(null);
  const captionId = useId();

  const locations = useMemo<Location[]>(() => {
    const states = [...new Set(properties.map((p) => p.state).filter((s): s is string => Boolean(s)))].sort(collator.compare);
    const cities = [...new Set(properties.map((p) => p.city).filter((c): c is string => Boolean(c)))].sort(collator.compare);
    return [...states.map((s) => ({ kind: 'State' as const, value: s })), ...cities.map((c) => ({ kind: 'City' as const, value: c }))];
  }, [properties]);
  const types = useMemo(() => [...new Set(properties.map((p) => p.type).filter((t): t is string => Boolean(t)))].sort(collator.compare), [properties]);
  // The management companies, a short list like the types.
  const managers = useMemo(() => [...new Set(properties.map((p) => p.managementCompany).filter((m): m is string => Boolean(m)))].sort(collator.compare), [properties]);

  const term = query.trim().toLowerCase();
  const shown = properties.filter((property) => matchesCriteria(property, value) && (!term || [property.name, property.address, property.city].some((text) => text?.toLowerCase().includes(term))));
  const rows = sort
    ? [...shown].sort((a, b) => {
        const x = sortValue(a, sort.key);
        const y = sortValue(b, sort.key);
        // A missing value sorts last either way.
        if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? 1 : -1;
        const order = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y));
        return sort.direction === 'asc' ? order : -order;
      })
    : shown;

  const picked = new Set(value.selected);
  const shownPicked = shown.filter((p) => picked.has(p.id)).length;
  const toggle = (id: string) => onChange({ ...value, selected: picked.has(id) ? value.selected.filter((s) => s !== id) : [...value.selected, id] });
  const toggleShown = () => {
    const shownIds = new Set(shown.map((p) => p.id));
    onChange({
      ...value,
      selected: shownPicked === shown.length ? value.selected.filter((id) => !shownIds.has(id)) : [...value.selected, ...shown.filter((p) => !picked.has(p.id)).map((p) => p.id)],
    });
  };
  // Ascending, descending, then off.
  const sortBy = (key: SortKey) =>
    setSort((current) => (current?.key !== key ? { key, direction: 'asc' } : current.direction === 'asc' ? { key, direction: 'desc' } : null));
  const header = (key: SortKey, label: string, align?: 'right') => (
    <TableCell align={align} sortDirection={sort?.key === key ? sort.direction : false}>
      <TableSortLabel active={sort?.key === key} direction={sort?.key === key ? sort.direction : 'asc'} onClick={() => sortBy(key)}>
        <HeaderLabel inButton>{label}</HeaderLabel>
      </TableSortLabel>
    </TableCell>
  );

  const empty =
    term && noMatch ? (
      noMatch
    ) : (
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="body2" color="textSecondary">
          {term ? `No property matches “${query.trim()}”.` : properties.length === 0 ? 'This group has no properties.' : 'No property matches these criteria.'}
        </Typography>
        {hasCriteria(value) && <Button onClick={() => onChange({ ...emptyFilter, selected: value.selected })}>Clear Criteria</Button>}
      </Stack>
    );

  const locationValue = locations.filter((l) => (l.kind === 'State' ? value.states : value.cities).includes(l.value));

  return (
    <Stack sx={{ gap: 2, minHeight: 0, flex: 1 }}>
      {/* The criteria, one row of fields on wide screens (Rules → Component size: one size per group); below `md`
          each takes a row, so the table keeps its room on phones. Group moved before
          the search, and Area is one field. */}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.75fr) minmax(0, 1.25fr) minmax(0, 1.5fr) minmax(0, 1.25fr)' } }}>
        <Autocomplete
          multiple
          limitTags={2}
          options={locations}
          groupBy={(l) => l.kind}
          getOptionLabel={(l) => l.value}
          isOptionEqualToValue={(a, b) => a.kind === b.kind && a.value === b.value}
          value={locationValue}
          onChange={(_, next) => onChange({ ...value, states: next.filter((l) => l.kind === 'State').map((l) => l.value), cities: next.filter((l) => l.kind === 'City').map((l) => l.value) })}
          noOptionsText="No state or city matches. Check the spelling."
          renderInput={(params) => <TextField {...params} label="Location" />}
          sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}
        />
        <TextField
          select
          label="Type"
          value={value.types}
          onChange={(event) => {
            const next = event.target.value as unknown as string[] | string;
            onChange({ ...value, types: typeof next === 'string' ? next.split(',') : next });
          }}
          slotProps={{ select: { multiple: true, renderValue: (selected) => (selected as string[]).join(', ') } }}
          sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}
        >
          {types.map((type) => (
            <MenuItem key={type} value={type}>
              {type}
            </MenuItem>
          ))}
        </TextField>
        {/* Management Company, a multiple Select as Type is. */}
        <TextField
          select
          label="Management Company"
          value={value.managers ?? []}
          onChange={(event) => {
            const next = event.target.value as unknown as string[] | string;
            onChange({ ...value, managers: typeof next === 'string' ? next.split(',') : next });
          }}
          disabled={managers.length === 0}
          slotProps={{ select: { multiple: true, renderValue: (selected) => (selected as string[]).join(', ') } }}
          sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}
        >
          {managers.map((manager) => (
            <MenuItem key={manager} value={manager}>
              {manager}
            </MenuItem>
          ))}
        </TextField>
        <AreaRangeField minArea={value.minArea} maxArea={value.maxArea} onChange={(bounds) => onChange({ ...value, ...bounds })} />
      </Box>

      {/* What the table includes, worded as a filter, not a scope. */}
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minHeight: 36 }}>
        <Typography id={captionId} role="status" variant="body2" color="textSecondary" sx={{ mr: 'auto' }}>
          {hasCriteria(value) || term ? `${hasCriteria(value) ? 'Filtered' : 'Narrowed'} to ${new Intl.NumberFormat().format(shown.length)} of ${plural(properties.length, 'property')}` : plural(properties.length, 'property')}
        </Typography>
        {countAction}
      </Stack>

      {view === 'cards' ? (
        <PropertyCards rows={rows} labelledBy={captionId} compact={compact} selecting={selecting} picked={picked} currentId={currentId} onToggle={toggle} onOpen={onOpen} empty={empty} />
      ) : (
      // On phones the dialog's whole body scrolls, so the table takes its full height instead of shrinking to a strip
      // that scrolls on its own.
      <TableContainer tabIndex={0} aria-labelledby={captionId} sx={{ minHeight: 0, flex: compact ? 'none' : 1, overflow: compact ? 'visible' : 'auto' }}>
        {/* The sticky header takes the dialog's surface, as Table's page says a sticky table off a card does. */}
        <Table
          stickyHeader
          aria-labelledby={captionId}
          sx={(theme) => ({
            '& .MuiTableCell-stickyHeader': {
              backgroundColor: (theme.vars ?? theme).palette.background.level5,
              ...theme.applyStyles('dark', { backgroundColor: (theme.vars ?? theme).palette.background.level2 }),
            },
          })}
        >
          <TableHead>
            <TableRow>
              {selecting && (
              <TableCell padding="checkbox">
                <Checkbox
                  checked={shown.length > 0 && shownPicked === shown.length}
                  indeterminate={shownPicked > 0 && shownPicked < shown.length}
                  disabled={shown.length === 0}
                  onChange={toggleShown}
                  slotProps={{ input: { 'aria-label': 'Pick every property shown' } }}
                />
              </TableCell>
              )}
              {header('name', 'Property')}
              {!compact && header('city', 'Location')}
              {!compact && header('type', 'Type')}
              {header('area', 'Area (ft²)', 'right')}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={(compact ? 2 : 4) + (selecting ? 1 : 0)}>{empty}</TableCell>
              </TableRow>
            )}
            {rows.map((property) => {
              const checked = picked.has(property.id);
              const labelId = `${captionId}-${property.id}`;
              const current = property.id === currentId;
              // In select mode, MUI's selectable table rows (the whole row toggles its
              // checkbox); otherwise the row opens its property as the scope, by click or Enter, the one in scope checked.
              const rowProps = selecting
                ? { role: 'checkbox', 'aria-checked': checked, tabIndex: -1, selected: checked, onClick: () => toggle(property.id) }
                : {
                    tabIndex: 0,
                    selected: current,
                    'aria-current': current ? ('true' as const) : undefined,
                    onClick: () => onOpen?.(property),
                    onKeyDown: (event: React.KeyboardEvent) => {
                      if (event.key === 'Enter') onOpen?.(property);
                    },
                  };
              return (
                <TableRow key={property.id} hover {...rowProps} sx={{ cursor: 'pointer' }}>
                  {selecting && (
                    <TableCell padding="checkbox">
                      <Checkbox checked={checked} slotProps={{ input: { 'aria-labelledby': labelId } }} />
                    </TableCell>
                  )}
                  <TableCell>
                    {/* The property's square photo before its name, as in the scope button. */}
                    <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5 }}>
                      <PropertyAvatar property={property} />
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                          <Typography id={labelId} variant="body2">
                            {property.name}
                          </Typography>
                          {/* A sold or inactive property says so after its name. */}
                          {property.inactive && <Chip variant="outlined" label="Inactive" />}
                          {!selecting && current && <Icon name="check" />}
                        </Stack>
                        {compact && (
                          <Typography variant="caption" color="textSecondary">
                            {[property.city, property.type, property.managementCompany].filter(Boolean).join(' · ')}
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </TableCell>
                  {!compact && <TableCell>{property.city}</TableCell>}
                  {!compact && <TableCell>{property.type}</TableCell>}
                  {/* A missing area says so in words, never a bare dash and never 0 (Table → Content). */}
                  <TableCell align="right">
                    {property.area === undefined ? (
                      <Typography component="span" variant="body2" color="textSecondary">
                        Not recorded
                      </Typography>
                    ) : (
                      new Intl.NumberFormat().format(property.area)
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      )}
    </Stack>
  );
}

type PropertyCardsProps = {
  rows: ScopeProperty[];
  /** Phones, where the dialog's whole body scrolls: the grid takes its full height instead of scrolling itself. */
  compact: boolean;
  labelledBy: string;
  selecting: boolean;
  picked: Set<string>;
  currentId?: string;
  onToggle: (id: string) => void;
  onOpen?: (property: ScopeProperty) => void;
  empty: ReactNode;
};

/**
 * The properties as a grid of outlined cards, each its square photo over its name,
 * city and type, and floor area. A card is one `CardActionArea`: it opens its property as the scope, or in select mode
 * picks it (the whole card is the checkbox, as a table row is). The property in scope and the picked ones take the
 * brand-blue outline.
 */
function PropertyCards({ rows, labelledBy, compact, selecting, picked, currentId, onToggle, onOpen, empty }: PropertyCardsProps) {
  if (rows.length === 0) return <Box sx={{ py: 1 }}>{empty}</Box>;
  return (
    // The cards 8px apart, as the app's card grids.
    <Box
      role="list"
      aria-labelledby={labelledBy}
      sx={{ minHeight: 0, flex: compact ? 'none' : 1, overflow: compact ? 'visible' : 'auto', display: 'grid', gap: 1, alignContent: 'start', gridAutoRows: 'max-content', gridTemplateColumns: (theme) => `repeat(auto-fill, minmax(${theme.spacing(18)}, 1fr))`, pb: 2 }}
    >
      {rows.map((property) => {
        const checked = picked.has(property.id);
        const current = property.id === currentId;
        const marked = selecting ? checked : current;
        const detail = [property.city, property.type].filter(Boolean).join(' · ');
        return (
          <Card key={property.id} role="listitem" variant="outlined" sx={marked ? { borderColor: 'secondary.main' } : undefined}>
            <CardActionArea
              {...(selecting
                ? { role: 'checkbox', 'aria-checked': checked, onClick: () => onToggle(property.id) }
                : { 'aria-current': current ? ('true' as const) : undefined, onClick: () => onOpen?.(property) })}
              sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}
            >
              <Box sx={{ position: 'relative' }}>
                {property.image ? (
                  <CardMedia component="img" image={property.image} alt="" sx={{ aspectRatio: '1 / 1', objectFit: 'cover' }} />
                ) : (
                  <Box sx={{ aspectRatio: '1 / 1', display: 'grid', placeItems: 'center', bgcolor: 'background.level0', color: 'text.secondary' }}>
                    <Icon name={levelIcon.property} fontSize="large" />
                  </Box>
                )}
                {(selecting || current) && (
                  <Box sx={{ position: 'absolute', top: (theme) => theme.spacing(1), left: (theme) => theme.spacing(1), display: 'flex', borderRadius: '50%', bgcolor: 'background.paper', color: marked ? 'secondary.main' : 'text.secondary' }}>
                    <Icon name={marked ? 'check_circle' : 'radio_button_unchecked'} fill={marked} />
                  </Box>
                )}
              </Box>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0 }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
                    {property.name}
                  </Typography>
                  {property.inactive && <Chip variant="outlined" label="Inactive" />}
                </Stack>
                {detail && (
                  <Typography variant="caption" color="textSecondary" noWrap>
                    {detail}
                  </Typography>
                )}
                <Typography variant="caption" color="textSecondary" noWrap sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {property.area === undefined ? 'Area not recorded' : `${new Intl.NumberFormat().format(property.area)}\u00a0ft²`}
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        );
      })}
    </Box>
  );
}

/**
 * The Group field, before the search, and the portfolio the scope is
 * in. A select whose list is: All properties, then the Company's
 * top-level groups, each with its icon and count. A group with sub-groups ends in a chevron; hovering or focusing it
 * opens a second column of its sub-groups (two levels at most; Right Arrow moves into it, Left Arrow back). Choosing sets
 * the scope to that group or sub-group, or All properties. A group with no properties is listed, disabled. On phones,
 * with no hover and no room for two columns, one column lists each group's sub-groups indented under it.
 */
function GroupField({ groups, selectedId, onChoose, compact }: { groups: ScopeGroup[]; selectedId: string | null; onChoose: (group?: ScopeGroup) => void; compact: boolean }) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const subListRef = useRef<HTMLUListElement>(null);
  const parentRefs = useRef(new Map<string, HTMLDivElement>());
  const [open, setOpen] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);
  const known = new Set(groups.map((group) => group.id));
  const subGroupsOf = (id: string) => groups.filter((group) => group.parentId === id);
  const topLevel = groups.filter((group) => !group.parentId || !known.has(group.parentId));
  const parent = parentId ? groups.find((group) => group.id === parentId) : undefined;
  const subGroups = parent ? subGroupsOf(parent.id) : [];
  const selected = selectedId ? groups.find((group) => group.id === selectedId) : undefined;
  const close = () => {
    setOpen(false);
    setParentId(null);
  };
  const choose = (group?: ScopeGroup) => {
    close();
    onChoose(group);
  };

  const row = (group: ScopeGroup | undefined, icon: IconName, level: 1 | 2): ReactNode => {
    const id = group?.id ?? 'all';
    const subs = group && level === 1 ? subGroupsOf(group.id) : [];
    const content = (
      <>
        <ListItemIcon sx={{ minWidth: 36 }}>
          <Icon name={icon} />
        </ListItemIcon>
        <ListItemText primary={group ? group.name : 'All properties'} secondary={group ? countGroup(group) : undefined} />
        {(group ? selectedId === group.id : !selectedId) && <Icon name="check" />}
      </>
    );
    if (compact) {
      // Phones: the row, then its sub-groups indented under it.
      return [
        <ListItem key={id} disablePadding>
          <ListItemButton disabled={group !== undefined && group.propertyIds.length === 0} onClick={() => choose(group)} sx={{ borderRadius: 1, pl: level === 2 ? 5 : 2 }}>
            {content}
          </ListItemButton>
        </ListItem>,
        ...subs.map((sub) => row(sub, levelIcon.group, 2)),
      ];
    }
    return (
      <ListItem key={id} disablePadding>
        <ListItemButton
          ref={(node: HTMLDivElement | null) => {
            if (group && node) parentRefs.current.set(group.id, node);
          }}
          // The open parent takes the selected fill.
          selected={level === 1 && subs.length > 0 && parentId === id}
          disabled={group !== undefined && group.propertyIds.length === 0}
          aria-haspopup={subs.length > 0 ? 'true' : undefined}
          aria-expanded={subs.length > 0 ? parentId === id : undefined}
          onClick={() => choose(group)}
          // A first-column row opens its sub-groups, or closes the second column when it has none.
          onMouseEnter={level === 1 ? () => setParentId(subs.length > 0 ? id : null) : undefined}
          onFocus={level === 1 ? () => setParentId(subs.length > 0 ? id : null) : undefined}
          onKeyDown={(event) => {
            if (level === 1 && event.key === 'ArrowRight' && subs.length > 0) {
              event.preventDefault();
              subListRef.current?.querySelector<HTMLElement>('.MuiListItemButton-root:not(.Mui-disabled)')?.focus();
            }
            if (level === 2 && event.key === 'ArrowLeft' && parentId) {
              event.preventDefault();
              parentRefs.current.get(parentId)?.focus();
            }
          }}
          sx={{ borderRadius: 1 }}
        >
          {content}
          {subs.length > 0 && <Icon name="chevron_right" />}
        </ListItemButton>
      </ListItem>
    );
  };

  return (
    <>
      <TextField
        ref={fieldRef}
        select
        label="Group"
        value={selected ? selected.id : 'all'}
        slotProps={{
          // The select's own menu never opens: the field opens the two-column list below, on the chosen sub-group's
          // column so its check shows.
          select: {
            open: false,
            onOpen: () => {
              setParentId(!compact && selected?.parentId && known.has(selected.parentId) ? selected.parentId : null);
              setOpen(true);
            },
            renderValue: () => selected?.name ?? 'All properties',
          },
        }}
        sx={{ width: { xs: '100%', sm: 280 }, flexShrink: 0 }}
      >
        <MenuItem value="all">All properties</MenuItem>
        {groups.map((group) => (
          <MenuItem key={group.id} value={group.id}>
            {group.name}
          </MenuItem>
        ))}
      </TextField>
      <Popover
        open={open}
        anchorEl={() => fieldRef.current!}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { display: 'flex', maxHeight: 420, maxWidth: 'calc(100vw - 32px)' } } }}
      >
        <List aria-label="Groups" sx={{ p: 1, width: 280, overflow: 'auto' }}>
          {row(undefined, levelIcon.portfolio, 1)}
          {topLevel.map((group) => row(group, levelIcon.group, 1))}
        </List>
        {!compact && parent && subGroups.length > 0 && (
          <List ref={subListRef} aria-label={parent.name} sx={{ p: 1, width: 280, overflow: 'auto', borderLeft: 1, borderColor: 'divider' }}>
            {subGroups.map((group) => row(group, levelIcon.group, 2))}
          </List>
        )}
      </Popover>
    </>
  );
}

/**
 * The floor area as one field. It reads the bounds
 * set ("50,000–200,000 ft²", "At least 50,000 ft²") and opens a small panel with the two bounds and Clear.
 */
function AreaRangeField({ minArea, maxArea, onChange }: { minArea?: number; maxArea?: number; onChange: (bounds: { minArea?: number; maxArea?: number }) => void }) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const words = describeFilter({ ...emptyFilter, minArea, maxArea })[0];
  const label = words ? words.charAt(0).toUpperCase() + words.slice(1) : '';
  return (
    <>
      <TextField
        ref={fieldRef}
        select
        label="Area"
        value={label ? 'set' : ''}
        slotProps={{ select: { open: false, onOpen: () => setOpen(true), renderValue: () => label } }}
        sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}
      >
        <MenuItem value="set">{label}</MenuItem>
      </TextField>
      <Popover
        open={open}
        anchorEl={() => fieldRef.current!}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      >
        {/* pt leaves room for the fields' floating labels. */}
        <Stack sx={{ p: 2, pt: 3, gap: 2, width: 320, maxWidth: 'calc(100vw - 32px)' }}>
          <Stack direction="row" sx={{ gap: 2 }}>
            <AreaField label="From" value={minArea} onChange={(value) => onChange({ minArea: value, maxArea })} autoFocus />
            <AreaField label="To" value={maxArea} onChange={(value) => onChange({ minArea, maxArea: value })} />
          </Stack>
          <Stack direction="row" sx={{ justifyContent: 'flex-end', gap: 1 }}>
            <Button onClick={() => onChange({ minArea: undefined, maxArea: undefined })} disabled={minArea === undefined && maxArea === undefined}>
              Clear
            </Button>
            <Button variant="contained" onClick={() => setOpen(false)}>
              Done
            </Button>
          </Stack>
        </Stack>
      </Popover>
    </>
  );
}

/** One floor-area bound: a number field in ft², empty for no bound. */
function AreaField({ label, value, onChange, autoFocus }: { label: string; value?: number; onChange: (value?: number) => void; autoFocus?: boolean }) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  const shown = parseArea(text) === value ? text : value === undefined ? '' : String(value);
  return (
    <TextField
      label={label}
      value={shown}
      autoFocus={autoFocus}
      onChange={(event) => {
        setText(event.target.value);
        onChange(parseArea(event.target.value));
      }}
      slotProps={{ htmlInput: { inputMode: 'numeric' }, input: { endAdornment: <InputAdornment position="end">ft²</InputAdornment> } }}
    />
  );
}

/** What the filter's footer says it holds: the picked properties, or what the criteria keep. */
function filterSummary(properties: ScopeProperty[], filter: ScopeFilter) {
  if (filter.selected.length > 0) {
    const set = filterSet(properties, filter);
    const outside = set.filter((p) => !matchesCriteria(p, filter)).length;
    return outside > 0 ? `${new Intl.NumberFormat().format(set.length)} picked · ${new Intl.NumberFormat().format(outside)} outside these criteria` : `${new Intl.NumberFormat().format(set.length)} picked`;
  }
  return hasCriteria(filter) ? `${plural(filterSet(properties, filter).length, 'property')} match` : 'Pick properties or set criteria';
}

/** The footer button's count, in title case: "1 Property", "12 Properties", read as "View 12 Properties". */
function doneCount(count: number) {
  const formatted = new Intl.NumberFormat().format(count);
  return new Intl.PluralRules().select(count) === 'one' ? `${formatted} Property` : `${formatted} Properties`;
}

/** A group's count, against the whole group where the user can open only part of it: "3 of 12 properties". */
function countGroup({ propertyIds, total }: ScopeGroup) {
  return total === undefined ? countProperties(propertyIds.length) : `${new Intl.NumberFormat().format(propertyIds.length)} of ${countProperties(total)}`;
}

/**
 * The Properties Scope dialog, one view. Top to bottom: on phones the current scope and the way up; the Group field (the portfolio the
 * scope is in) with the search after it; recent scopes; the criteria; the count with Select Properties; then a table of
 * the group's properties the criteria and the search keep. A row opens its property as the scope and closes the dialog;
 * in select mode each row has a checkbox to pick properties by hand. Choosing a group sets the scope and keeps the dialog
 * open, so the criteria narrow within it. The criteria and picks are the filter on the scope. There are no saved
 * portfolios: a person works within the groups their Admin defined and refines inside them.
 */
function ScopeDialog({ open, fullScreen, groups, properties, value, recent, filter, onFilterChange, here, up, onClose, onChoose, onScope }: ScopeDialogProps) {
  const [query, setQuery] = useState('');
  const [selecting, setSelecting] = useState(false);
  // List or Cards, kept while the page is open.
  const [view, setView] = useState<PropertiesView>('list');
  // Without onFilterChange the criteria still narrow the table, on a filter of the dialog's own.
  const [ownFilter, setOwnFilter] = useState<ScopeFilter>(emptyFilter);
  const titleId = useId();

  const groupById = new Map(groups.map((group) => [group.id, group]));
  const propertyById = new Map(properties.map((property) => [property.id, property]));

  // The group the scope is in: the group itself, or the one its property was chosen through.
  const portfolioId = value.level === 'group' ? value.id : value.level === 'property' ? value.groupId : undefined;
  const scopeGroup = portfolioId ? groupById.get(portfolioId) : undefined;
  const scopeProperties = scopeGroup ? properties.filter((property) => scopeGroup.propertyIds.includes(property.id)) : properties;

  const live = onFilterChange ? (filter ?? emptyFilter) : ownFilter;
  const setLive = onFilterChange ?? setOwnFilter;

  // Open on the current scope, with the search empty and not selecting. Never in
  // select mode on opening, even with properties picked; Select Properties shows the picks.
  const reset = () => {
    setQuery('');
    setSelecting(false);
  };

  const recentRows = recent
    .map((scope) => {
      if (scope.level === 'portfolio') return { scope, name: 'Portfolio' };
      const name = scope.level === 'property' ? propertyById.get(scope.id)?.name : groupById.get(scope.id)?.name;
      return name ? { scope, name } : null;
    })
    .filter((row) => row !== null)
    .slice(0, 5);

  // A search that keeps nothing in a group may still find the property elsewhere: offer the whole portfolio.
  const term = query.trim().toLowerCase();
  const foundElsewhere =
    scopeGroup && term && properties.some((property) => !scopeGroup.propertyIds.includes(property.id) && [property.name, property.address, property.city].some((text) => text?.toLowerCase().includes(term)));
  const noMatch = foundElsewhere ? (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <Typography variant="body2" color="textSecondary">
        No property in {scopeGroup.name} matches “{query.trim()}”.
      </Typography>
      <Button onClick={() => onScope({ level: 'portfolio' })}>Search All Properties</Button>
    </Stack>
  ) : undefined;

  const selectToggle = (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
      <Button startIcon={<Icon name={selecting ? 'close' : 'checklist'} />} aria-pressed={selecting} onClick={() => setSelecting(!selecting)}>
        {selecting ? 'Stop Selecting' : 'Select Properties'}
      </Button>
      {/* The properties as a list or as cards. */}
      <ToggleButtonGroup exclusive value={view} onChange={(_, next: PropertiesView | null) => next && setView(next)} aria-label="Properties view">
        <ToggleButton value="list" aria-label="List">
          <Icon name="format_list_bulleted" />
        </ToggleButton>
        <ToggleButton value="cards" aria-label="Cards">
          <Icon name="grid_view" />
        </ToggleButton>
      </ToggleButtonGroup>
    </Stack>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      fullScreen={fullScreen}
      aria-labelledby={titleId}
      slotProps={{
        transition: { onEnter: reset },
        // Pinned near the top on wide screens and the viewport's height below that margin, so the table has room and
        // the dialog doesn't jump as the rows change.
        paper: {
          sx: {
            overscrollBehavior: 'contain',
            ...(!fullScreen && { alignSelf: 'flex-start', mt: 10, height: (theme) => `calc(100dvh - ${theme.spacing(14)})` }),
          },
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 1, pl: 3 }}>
        <Typography id={titleId} variant="h5" component="h2" sx={{ flex: 1, minWidth: 0 }} noWrap>
          Properties Scope
        </Typography>
        <IconButton aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </IconButton>
      </Stack>
      {/* On phones a compact header names the current scope, with its check, and the level above it as the first row,
          which goes up as the header's back button does. */}
      {here && (
        <List aria-label="Current Scope" sx={{ px: 1, py: 0 }}>
          <ListItem sx={{ px: 2 }}>
            <ListItemIcon sx={{ minWidth: 36 }}>
              <Icon name={here.icon} />
            </ListItemIcon>
            <ListItemText primary={here.name} secondary={here.detail} />
            <Icon name="check" />
          </ListItem>
          {up && (
            <ListItem disablePadding>
              <ListItemButton onClick={() => onChoose(up.scope)} sx={{ borderRadius: 1 }}>
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <Icon name="arrow_upward" />
                </ListItemIcon>
                <ListItemText primary={up.label} />
              </ListItemButton>
            </ListItem>
          )}
        </List>
      )}
      {/* pt leaves room for the fields' floating labels. On phones the whole body scrolls; on wide screens the table does. */}
      <Stack sx={{ px: 3, pt: 1, gap: 2, minHeight: 0, flex: 1, overflowY: fullScreen ? 'auto' : undefined }}>
        {/* The Group field before the search, one row from `sm`. */}
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2 }}>
          <GroupField groups={groups} selectedId={scopeGroup?.id ?? null} onChoose={(group) => onScope(group ? { level: 'group', id: group.id } : { level: 'portfolio' })} compact={fullScreen} />
          <TextField
            autoFocus
            fullWidth
            label="Search by name, address or city"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Icon name="search" />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Stack>
        {recentRows.length > 0 && (
          <Stack direction="row" component="section" aria-label="Recent" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="body2" color="textSecondary">
              Recent
            </Typography>
            {recentRows.map(({ scope, name }) => (
              <Chip
                key={`${scope.level}:${scope.level === 'portfolio' ? '' : scope.id}`}
                variant="outlined"
                icon={<Icon name={levelIcon[scope.level]} />}
                label={name}
                onClick={() => onChoose(scope)}
              />
            ))}
          </Stack>
        )}
        <ScopeFilterView
          properties={scopeProperties}
          value={live}
          onChange={setLive}
          compact={fullScreen}
          query={query}
          selecting={selecting}
          countAction={selectToggle}
          onOpen={(property) => onChoose({ level: 'property', id: property.id, ...(scopeGroup && { groupId: scopeGroup.id }) })}
          currentId={value.level === 'property' ? value.id : undefined}
          noMatch={noMatch}
          view={view}
        />
      </Stack>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, px: 3, py: 2, flexWrap: 'wrap', borderTop: 1, borderColor: 'divider' }}>
        {/* On phones the count takes its own line, above the buttons. */}
        <Typography variant="body2" color="textSecondary" sx={{ mr: 'auto', flexBasis: { xs: '100%', sm: 'auto' }, fontVariantNumeric: 'tabular-nums' }}>
          {isFilterActive(live) ? filterSummary(scopeProperties, live) : scopeGroup ? `${scopeGroup.name} · ${countProperties(scopeGroup.propertyIds.length)}` : `All ${countProperties(properties.length)}`}
        </Typography>
        <Stack direction="row" sx={{ ml: 'auto', gap: 1 }}>
          <Button onClick={() => setLive(emptyFilter)} disabled={!isFilterActive(live)}>
            Clear
          </Button>
          {/* Large, a one-off: the dialog's one way out with the count the scope and filter leave ("View 12 Properties"). */}
          <Button size="large" variant="contained" onClick={onClose} sx={{ fontVariantNumeric: 'tabular-nums' }}>
            View {doneCount(isFilterActive(live) ? filterSet(scopeProperties, live).length : scopeProperties.length)}
          </Button>
        </Stack>
      </Stack>
    </Dialog>
  );
}
