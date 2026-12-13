import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Slide from '@mui/material/Slide';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useColorScheme, useTheme } from '@mui/material/styles';
import { useContentWidth } from './contentWidth';
import { PageScrollProvider, useElementHeight } from './pageScroll';
import { Icon, type IconName } from '../icons';

/** A page within a section, listed in the section panel. */
export type AppShellPanelItem = {
  /** Identifies the page in `page` and `onPageChange`. */
  id: string;
  /** The page's name. */
  label: string;
  /** The icon before the name. */
  icon: IconName;
  /** A second line under the name, such as the item's type. */
  secondary?: string;
  /** A count at the end of the row, such as open issues. */
  count?: number;
  /** Where the page lives, if it has a URL: the row renders as a link. */
  href?: string;
  /** The page's type, matched against the panel's `filter` options, such as `'report'`. */
  kind?: string;
  /** What the row's icon means, where it carries meaning, such as a workspace's type ("Report"): it names the icon, with a tooltip. Default none: the icon is decorative. */
  iconLabel?: string;
  /** Whether the page is being generated: a 16px `CircularProgress` at the row's end, named Generating. Default `false`. */
  busy?: boolean;
  /** Whether the row is pinned to the top of its list: a pin on the row, named Pinned. The app orders the items. Default `false`. */
  pinned?: boolean;
  /** The row's actions, such as Pin to Top, Archive and Delete, in a More Actions button at the row's end, shown on hover, on focus and while its menu is open, and always on a touch screen. Default none: no button. */
  actions?: AppShellItemAction[];
};

/** One action in a panel row's More Actions menu. */
export type AppShellItemAction = {
  /** Identifies the action. */
  id: string;
  /** The action's name, in Title Case: "Pin to Top". */
  label: string;
  /** The icon before the name. */
  icon: IconName;
  /** Sets the action in `error.main`, after a divider, as Delete is. List destructive actions last. Default `false`. */
  destructive?: boolean;
  /** Called when the action is chosen; the menu closes first. */
  onClick: () => void;
};

/** A labelled part of a panel's list, such as one type of workspace: its label collapses its rows. */
export type AppShellPanelGroup = {
  /** Identifies the part. */
  id: string;
  /** The part's name, in Title Case, on a button that collapses and expands its rows: "Reports". Default none: its rows have no label and always show, set off from the part before by the panel's `dividers`. */
  label?: string;
  /** The part's pages, in order. A part with none keeps its label, so its `add` button stays. */
  items: AppShellPanelItem[];
  /** A plus at the label's end for adding to the part, named by `label` ("New Report"): shown on hover, on focus, and always on a touch screen. Left out of the phone menu, so put the same action in the page too. Default none: no button. */
  add?: { label: string; onClick: () => void };
  /** Whether a labelled part starts closed, until the person opens it. Default `false`. */
  startCollapsed?: boolean;
};

/** A section's panel: its pages, with search. */
export type AppShellPanel = {
  /** The pages, in order. With `groups`, the pages that belong to no part, listed before the parts. */
  items: AppShellPanelItem[];
  /** Labelled parts of the list after `items`, in order, each label a button that collapses its rows; what is collapsed lasts while the panel is mounted. For a section that sorts its pages by kind, as Home sorts workspaces by type. Default none: one list. */
  groups?: AppShellPanelGroup[];
  /** Pages above the list that the `filter` never narrows and no part holds, such as All. Default none. */
  topItems?: AppShellPanelItem[];
  /** Draws a divider across the panel between parts without a label. It is the only line a panel draws. Default `false`. */
  dividers?: boolean;
  /** Controls under the panel's header, such as a New button. Left out of the phone menu, so put the same action in the page too. */
  actions?: ReactNode;
  /** Content under the list, such as the company name. */
  footer?: ReactNode;
  /** Shows the System, Light and Dark appearance control under the list, as My account does. Default `false`. */
  colorScheme?: boolean;
  /**
   * A filter that narrows the pages to one `kind`, such as Home's workspace types: a button in the panel's header with a
   * menu. `label` names the button and its menu; each option's `value` matches the items' `kind`. `inline: true` puts it
   * in words instead: one full-width small select under the panel's actions, All first, in place of the button (default
   * `false`).
   */
  filter?: { label: string; options: { value: string; label: string }[]; inline?: boolean };
  /** One icon button in the panel's header, before its collapse control, for a section-wide action such as Notifications' preferences. Left out of the phone menu, so put the same action in the page too. */
  headerAction?: { label: string; icon: IconName; onClick: () => void };
};

/** A top-level section of the app, shown as an icon in the rail. */
export type AppShellSection = {
  /** Identifies the section in `section` and `onSectionChange`. */
  id: string;
  /** The section's name: its tooltip, its panel's heading and the panel's landmark label. */
  label: string;
  /** Where the section lives, if it has a URL: the rail item renders as a link. */
  href?: string;
  /** A short note read with the label, such as "10 unread". It puts a dot on the icon, or `count` when there is one. */
  badge?: string;
  /** A number on the icon in place of the dot, such as unread notifications. Give `badge` the words for it. */
  count?: number;
  /** Where the section sits in the rail: with the other sections, or at the bottom, as Notifications and My account do. Default `'start'`. */
  placement?: 'start' | 'end';
  /** The section's pages. Leave it out for a section with no pages of its own: it has no panel. */
  panel?: AppShellPanel;
  /**
   * A section that is a popover rather than a place, such as Notifications: what it holds, drawn in a popover beside its
   * rail item, with `close` to call when the content opens something else. Hover opens it and a click pins it open until
   * Escape or a click outside; it never becomes the current section. On phones it is a level of the menu. Leave `panel`
   * out. Default none.
   */
  popover?: (close: () => void) => ReactNode;
  /** Leaves the section out of the phone menu, for one that's rarely used on a phone. Default `false`. */
  hideOnPhone?: boolean;
  /** A section the account doesn't have but can upgrade to: the circled plus (`add_circle`) in the disabled color in place of its icon, its name as its tooltip, no badge and no panel. Choosing it opens its upgrade page through `onSectionChange`. To hide one, leave it out of `sections`. Default `false`. */
  missing?: boolean;
} & (
  | {
      /** The rail icon. */
      icon: IconName;
      initials?: never;
    }
  | {
      /** Initials on an avatar in place of the icon, for the signed-in person's section (My account). */
      initials: string;
      icon?: never;
    }
);

/** A result the app's `onSearch` adds to the search dialog beyond the pages: a file, a record, anything with a place to go. */
export type AppShellSearchResult = {
  /** Identifies the result in the list. */
  id: string;
  /** The result's name, as the row's first line. */
  label: string;
  /** Where it is, as the row's second line: the building, the folder. */
  detail: string;
  /** The row's icon, from `src/icons`. */
  icon: IconName;
  /** Opens the result; the dialog closes first. */
  onChoose: () => void;
  /**
   * The heading the result lists under, its kind in Title Case, such as Meters. Return a group's results together. With
   * any grouped result, each group lists under its heading and the page matches come first, under Pages. Default none.
   */
  group?: string;
};

/** A company the person belongs to. */
export type AppShellCompany = {
  /** Identifies the company in `onCompanyChange`. */
  id: string;
  /** The company's name. */
  name: string;
  /** A second line in the switcher, such as the person's role there. */
  detail?: string;
  /** The company's mark, as an image URL, shown edge to edge on a white tile (marks are drawn for white). Without one, the company's initials stand in. */
  logo?: string;
  /** The company's mark for the dark scheme, as an image URL, shown on a black tile in place of `logo` there. Default none: `logo` in both schemes. */
  logoDark?: string;
};

export type AppShellProps = {
  /** The company the person is in: the rail's first button on wide screens, and the company button at the foot of the phone menu. */
  company: AppShellCompany;
  /** Every company the person belongs to, the current one included. The company button opens a menu of them, with the current one checked. Default the current company alone. */
  companies?: AppShellCompany[];
  /** The top-level sections, in rail order, each with its panel. */
  sections: AppShellSection[];
  /** The id of the current section. */
  section: string;
  /** The id of the current page in the current section's panel. */
  page?: string;
  /** Header content at the start, after the panel toggle: the scope button. On phones it fills the header between the menu button and `headerEnd`. */
  headerStart?: ReactNode;
  /** Header content at the end: actions such as Ask Enertiv. On phones there's room for an icon button, not a labelled one. */
  headerEnd?: ReactNode;
  /** A row under the header, the full width of the page column and pinned with it, such as the scope filter's chips. Default none. */
  headerBelow?: ReactNode;
  /** A side column at the end, such as the assistant. Shown while `asideOpen`; on phones (below `md`) it opens as a bottom sheet. */
  aside?: ReactNode;
  /** Whether `aside` is shown. Default `false`. */
  asideOpen?: boolean;
  /** At `md` and up, whether the aside is a column beside the page (`true`) or floats over it at the bottom right (`false`), where its header drags it. Put the Dock and Undock control in the aside's own header. Default `true`. */
  asideDocked?: boolean;
  /** The aside column's starting width in pixels, between 280 and 560; the floating aside starts at it until it has a size of its own (`defaultAsideFloatSize`). Default `344`. */
  defaultAsideWidth?: number;
  /** Called with the new width after the aside column is resized, so the app can remember it. */
  onAsideWidthChange?: (width: number) => void;
  /** Where the floating aside starts, as its distance from the window's right and bottom edges. Default `null`: the bottom right corner, 16px in. */
  defaultAsidePosition?: AppShellAsidePosition | null;
  /** Called with the floating aside's position after it's dragged, or `null` after a double-click on its header puts it back in the corner, so the app can remember it. */
  onAsidePositionChange?: (position: AppShellAsidePosition | null) => void;
  /** The floating aside's starting size, apart from the docked column's width: where it was last resized to. Default `null`: `defaultAsideWidth` wide, and up to 640px tall. */
  defaultAsideFloatSize?: AppShellAsideSize | null;
  /** Called with the floating aside's size after it's resized from an edge or corner, or `null` after a double-click on its header puts its size back, so the app can remember it. */
  onAsideFloatSizeChange?: (size: AppShellAsideSize | null) => void;
  /** The accessible name of `aside`, such as "Ask Enertiv". Default `'Side Panel'`. */
  asideLabel?: string;
  /** Called when the bottom sheet's scrim or Escape closes `aside`. */
  onAsideClose?: () => void;
  /**
   * A record of one object, such as `RecordDrawer`, floating over the page inside the frame at the right, as the
   * undocked section panel floats at the left: elevation 2, 8px in from the frame's right, top and bottom edges, the
   * theme radius, above the aside whether docked or floating, with the page live beneath and no scrim. On phones it
   * is a full-screen sheet. Default none: nothing while no record is open.
   */
  detail?: ReactNode;
  /** The accessible name of `detail`, such as the object's name. Default `'Record'`. */
  detailLabel?: string;
  /** Draws `detail`'s outline on wide screens in `border.level2`, stronger than its usual `divider`, where its content doesn't show its edge over the page. Default `false`. */
  detailOutlined?: boolean;
  /**
   * What covers the page's header and content on wide screens, such as Ask Enertiv full screen: the rail, the section
   * panel, the aside and `detail` stay beside it, and the page stays mounted under it, inert. Escape inside it calls
   * `onCoverClose`. Search moves to the rail while it's shown. Phones leave it out: their sheet is already full screen.
   * Default none.
   */
  cover?: ReactNode;
  /** The accessible name of `cover`, such as "Ask Enertiv". */
  coverLabel?: string;
  /** Called when Escape is pressed inside `cover`, so the app can close it. */
  onCoverClose?: () => void;
  /** Leaves the header out on wide screens, for a page with no scope and no page-wide actions. Phones keep theirs, which holds the menu button. Default `false`. */
  hideHeader?: boolean;
  /** Whether the page is still loading. A panel docking from the floating panel keeps its overlay up until this is `false`, so the page behind it never shows mid-load. Default `false`. */
  loading?: boolean;
  /** Whether the section panel starts docked on wide screens. Undocked, it opens over the page while a rail item is hovered. Default `true`. */
  defaultPanelOpen?: boolean;
  /** Called when the section panel docks or undocks on wide screens, so the app can remember it. */
  onPanelOpenChange?: (open: boolean) => void;
  /** The section panel's starting width in pixels, between 220 and 380. Default `256`. */
  defaultPanelWidth?: number;
  /** Called with the new width after the panel is resized, so the app can remember it. */
  onPanelWidthChange?: (width: number) => void;
  /** Called with a section's id when it's chosen in the rail. */
  onSectionChange?: (section: string) => void;
  /** Called with a page's id and its section's id when it's chosen in a panel. The section differs from `section` when the page was chosen from another section's panel. */
  onPageChange?: (page: string, section: string) => void;
  /** Called with a company's id when it's chosen in the company menu. */
  onCompanyChange?: (company: string) => void;
  /** Finds results beyond the pages for a search term (files at any building, records): they list after the page matches, each saying where it is, and under a heading per `group` where they have one. Default none: the dialog finds pages only. */
  onSearch?: (term: string) => AppShellSearchResult[];
  /** The search field's label, and what the dialog says it finds. Default `'Search Pages'`, or `'Search Pages and Files'` with `onSearch`. */
  searchLabel?: string;
  /** Adds an Add Company row at the foot of the company menu, which calls this. Default none: no row. */
  onAddCompany?: () => void;
  /** The page. */
  children: ReactNode;
};

/** The floating aside's place: its distance in pixels from the window's right and bottom edges. */
export type AppShellAsidePosition = { right: number; bottom: number };
/** The floating aside's size in pixels. */
export type AppShellAsideSize = { width: number; height: number };

const railWidth = 64;
const minPanelWidth = 220;
const maxPanelWidth = 380;
const minAsideWidth = 280;
const maxAsideWidth = 560;
/** The gap round the frame, in theme spacing units: 4px from the window's top, right and bottom; the rail takes the left. The floating panel and the record in `detail` sit a further 8px inside the frame. */
const frameGap = 0.5;
/** The undocked panel is the docked panel's width less this, its 8px inset, so its right edge lands where the docked panel's would. */
const flyoutInset = 8;
/** How long the pointer rests on a rail item before its panel floats: short, so the panel doesn't feel late, but long enough that crossing the rail doesn't open each one. */
const flyoutOpenDelay = 80;
/** How long the undocked panel stays after the pointer leaves the rail and panel, so it survives a diagonal move. */
const flyoutCloseDelay = 200;

const clampWidth = (width: number) => Math.round(Math.min(maxPanelWidth, Math.max(minPanelWidth, width)));
const clampAside = (width: number) => Math.round(Math.min(maxAsideWidth, Math.max(minAsideWidth, width)));

/**
 * A navigation row's click. A row with an `href` is a link: a plain left click is the app's, which changes the page
 * without a reload; a click with a modifier key or another button is the browser's, which opens the link in a new tab
 * or window.
 */
const rowClick = (href: string | undefined, choose: () => void) => (event: MouseEvent) => {
  if (href) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
  }
  choose();
};

/** Where the docking panel's overlay is, relative to the shell: at the floating panel's place, then the docked slot's. */
type MorphRect = { top: number; left: number; width: number; height: number };
type Morph = {
  id: string;
  from: MorphRect;
  to: MorphRect;
  /** `from`: at the floating panel's place, for one frame. `to`: growing into the docked slot. `grown`: there, holding until the page has loaded, then fading out over the docked panel. */
  phase: 'from' | 'to' | 'grown';
};
const rectIn = (el: Element, root: Element): MorphRect => {
  const a = el.getBoundingClientRect();
  const b = root.getBoundingClientRect();
  return { top: a.top - b.top, left: a.left - b.left, width: a.width, height: a.height };
};

/** A panel row's More Actions button and its menu; a destructive action follows a divider, in `error.main`. */
function RowActions({ item }: { item: AppShellPanelItem }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const actions = item.actions ?? [];
  const firstDestructive = actions.findIndex((action) => action.destructive);
  return (
    <>
      <Tooltip title="More Actions">
        <IconButton
          className="row-actions"
          edge="end"
          aria-label={`More Actions for ${item.label}`}
          aria-haspopup="menu"
          aria-expanded={Boolean(anchor)}
          onClick={(event) => setAnchor(event.currentTarget)}
          // Shown while its menu is open, whatever the pointer does.
          sx={anchor ? { opacity: 1 } : undefined}
        >
          <Icon name="more_horiz" />
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { 'aria-label': `Actions for ${item.label}` } }}
      >
        {actions.flatMap((action, index) => [
          ...(index === firstDestructive && index > 0 ? [<Divider key={`${action.id}-divider`} />] : []),
          <MenuItem
            key={action.id}
            onClick={() => {
              setAnchor(null);
              action.onClick();
            }}
            sx={action.destructive ? { color: 'error.main' } : undefined}
          >
            <ListItemIcon sx={action.destructive ? { color: 'error.main' } : undefined}>
              <Icon name={action.icon} />
            </ListItemIcon>
            <ListItemText primary={action.label} />
          </MenuItem>,
        ])}
      </Menu>
    </>
  );
}

/** A row with actions hides its More Actions button until hover or focus, except on a touch screen, where it always shows. */
const actionRowSx = {
  '& .row-actions': { opacity: 0 },
  '&:hover .row-actions, &:focus-within .row-actions': { opacity: 1 },
  '@media (hover: none)': { '& .row-actions': { opacity: 1 } },
} as const;

/** A panel row's list item: with a More Actions button as its secondary action when the item has actions. */
const rowItemProps = (item: AppShellPanelItem) =>
  item.actions?.length
    ? { sx: { mb: 0.5, ...actionRowSx }, secondaryAction: <RowActions item={item} /> }
    : { sx: { mb: 0.5 } };

/**
 * A page's icon (named, with a tooltip, when it carries meaning), name, second line, and at its end the generating
 * indicator, the pin and the count. `tooltips: false` on phones, where there's no hover.
 */
function PageRow({ item, tooltips, secondaryVariant }: { item: AppShellPanelItem; tooltips: boolean; secondaryVariant?: 'caption' }) {
  const icon = item.iconLabel ? (
    <Icon name={item.icon} aria-hidden={false} role="img" aria-label={item.iconLabel} />
  ) : (
    <Icon name={item.icon} />
  );
  return (
    <>
      <ListItemIcon sx={{ minWidth: 36 }}>
        {item.iconLabel && tooltips ? (
          <Tooltip title={item.iconLabel} placement="left">
            {icon}
          </Tooltip>
        ) : (
          icon
        )}
      </ListItemIcon>
      <ListItemText
        primary={item.label}
        secondary={item.secondary}
        slotProps={secondaryVariant ? { secondary: { variant: secondaryVariant } } : undefined}
      />
      {item.busy && <CircularProgress size={16} aria-label="Generating" sx={{ ml: 1, flexShrink: 0 }} />}
      {item.pinned && (
        <Icon
          name="push_pin"
          fontSize="small"
          color="action"
          aria-hidden={false}
          role="img"
          aria-label="Pinned"
          sx={{ ml: 1, flexShrink: 0 }}
        />
      )}
      {item.count !== undefined && (
        <Typography variant="caption" color="textSecondary" sx={{ ml: 1, fontVariantNumeric: 'tabular-nums' }}>
          {new Intl.NumberFormat().format(item.count)}
        </Typography>
      )}
    </>
  );
}

type SectionPanelProps = {
  section: AppShellSection & { panel: AppShellPanel };
  page?: string;
  width: number | string;
  /** The header button: collapse when docked, dock when floating. */
  toggle: { label: string; icon: IconName; onClick: () => void };
  onChoose: (page: string) => void;
};

/** A section's title, header buttons (filter, the panel's action, collapse or dock), actions and pages. Docked or floating over the page. */
function SectionPanel({ section, page, width, toggle, onChoose }: SectionPanelProps) {
  const { panel, label } = section;
  const [kind, setKind] = useState<string | null>(null);
  const [filterButton, setFilterButton] = useState<HTMLElement | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const groupId = useId();
  const byKind = (item: AppShellPanelItem) => kind === null || item.kind === kind;
  const items = panel.items.filter(byKind);
  // A part with nothing in it keeps its label, and so its plus, unless the filter is what emptied it.
  const groups = (panel.groups ?? [])
    .map((group) => ({ ...group, items: group.items.filter(byKind) }))
    .filter((group) => group.items.length > 0 || kind === null);
  const shown = items.length + groups.reduce((count, group) => count + group.items.length, 0);
  const row = (item: AppShellPanelItem) => (
    <ListItem key={item.id} disablePadding {...rowItemProps(item)}>
      <ListItemButton
        selected={item.id === page}
        aria-current={item.id === page ? 'page' : undefined}
        onClick={rowClick(item.href, () => onChoose(item.id))}
        {...(item.href ? { component: 'a', href: item.href } : {})}
        sx={{ borderRadius: 1 }}
      >
        <PageRow item={item} tooltips secondaryVariant="caption" />
      </ListItemButton>
    </ListItem>
  );
  const chosen = panel.filter?.options.find((option) => option.value === kind);
  const filterName = panel.filter && (chosen ? `${panel.filter.label}: ${chosen.label}` : panel.filter.label);
  return (
    <Stack component="nav" aria-label={label} sx={{ width, flexShrink: 0, minHeight: 0, height: '100%' }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, p: 2, pr: 1 }}>
        <Typography variant="h5" component="h2" noWrap sx={{ flex: 1 }}>
          {label}
        </Typography>
        {panel.filter && !panel.filter.inline && (
          <>
            <Tooltip title={filterName}>
              <IconButton
                ref={setFilterButton}
                aria-label={filterName}
                aria-haspopup="menu"
                aria-expanded={filterOpen}
                onClick={() => setFilterOpen(true)}
              >
                <Badge variant="dot" color="secondary" invisible={kind === null}>
                  <Icon name="tune" />
                </Badge>
              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={filterButton}
              open={filterOpen}
              onClose={() => setFilterOpen(false)}
              slotProps={{ list: { 'aria-label': panel.filter.label } }}
            >
              {[{ value: null as string | null, label: 'All' }, ...panel.filter.options].map((option) => (
                <MenuItem
                  key={option.value ?? 'all'}
                  role="menuitemradio"
                  aria-checked={kind === option.value}
                  selected={kind === option.value}
                  onClick={() => {
                    setKind(option.value);
                    setFilterOpen(false);
                  }}
                >
                  <ListItemText primary={option.label} />
                  {kind === option.value && <Icon name="check" sx={{ ml: 2 }} />}
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
        {panel.headerAction && (
          <Tooltip title={panel.headerAction.label}>
            <IconButton aria-label={panel.headerAction.label} onClick={panel.headerAction.onClick}>
              <Icon name={panel.headerAction.icon} />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip title={toggle.label}>
          <IconButton aria-label={toggle.label} onClick={toggle.onClick}>
            <Icon name={toggle.icon} />
          </IconButton>
        </Tooltip>
      </Stack>
      {panel.actions && <Box sx={{ mx: 2, mb: 2 }}>{panel.actions}</Box>}
      {panel.filter?.inline && (
        // The filter in words, one field under the actions, All first, so it fits one row at any panel width.
        <Box sx={{ px: 2, pb: 2 }}>
          <TextField
            select
            fullWidth
            label={panel.filter.label}
            value={kind ?? 'all'}
            onChange={(event) => setKind(event.target.value === 'all' ? null : event.target.value)}
          >
            {[{ value: 'all', label: 'All' }, ...panel.filter.options].map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      )}
      {/* MUI's dense list: tighter rows for a desktop sidebar, with body2 text. */}
      <List dense sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 1, py: 0 }}>
        {panel.topItems?.map(row)}
        {items.map(row)}
        {groups.map((group, index) => {
          const first = index === 0 && items.length === 0 && !panel.topItems?.length;
          if (!group.label) {
            return (
              <li key={group.id}>
                {/* The line takes back the list's 8px inset, and the row above it ends in 4px. */}
                {panel.dividers && !first && <Divider component="div" aria-hidden sx={{ mx: -1, mt: 0.5, mb: 1 }} />}
                <List dense disablePadding>
                  {group.items.map(row)}
                </List>
              </li>
            );
          }
          // A part the person hasn't toggled keeps its starting state.
          const open = !(collapsed[group.id] ?? group.startCollapsed ?? false);
          return (
            // A part of the list: its label, a button across the row that collapses its rows, with a chevron after its
            // words; the plus lies over the button's end as a button of its own.
            <li key={group.id}>
              <Box
                sx={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  mt: first ? 0 : 1,
                  // The plus hides until the label's row is hovered or holds focus, as a row's More Actions button does,
                  // and always shows on a touch screen.
                  '& .group-add': { opacity: 0 },
                  '&:hover .group-add, &:focus-within .group-add': { opacity: 1 },
                  '@media (hover: none)': { '& .group-add': { opacity: 1 } },
                }}
              >
                <ButtonBase
                  aria-expanded={open}
                  aria-controls={open ? `${groupId}-${group.id}-list` : undefined}
                  onClick={() => setCollapsed((state) => ({ ...state, [group.id]: open }))}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    justifyContent: 'flex-start',
                    gap: 0.5,
                    pl: 2,
                    // Room for the plus.
                    pr: group.add ? 5 : 1,
                    py: 0.75,
                    borderRadius: 1,
                    typography: 'caption',
                    // Secondary, not tertiary: the label is a control, and tertiary text is under 4.5:1.
                    color: 'text.secondary',
                    '&:hover': { bgcolor: 'action.hover' },
                    '&.Mui-focusVisible': { bgcolor: 'action.focus' },
                  }}
                >
                  <Box component="span" id={`${groupId}-${group.id}`} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {group.label}
                  </Box>
                  <Icon name={open ? 'expand_more' : 'chevron_right'} fontSize="small" />
                </ButtonBase>
                {group.add && (
                  <Tooltip title={group.add.label}>
                    <IconButton
                      className="group-add"
                      aria-label={group.add.label}
                      onClick={group.add.onClick}
                      sx={{ position: 'absolute', right: (theme) => theme.spacing(1) }}
                    >
                      <Icon name="add" fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
              {open && (
                <List dense disablePadding id={`${groupId}-${group.id}-list`} aria-labelledby={`${groupId}-${group.id}`}>
                  {group.items.map(row)}
                </List>
              )}
            </li>
          );
        })}
      </List>
      {shown === 0 && chosen && (
        <Typography variant="body2" color="textSecondary" role="status" sx={{ px: 2, pb: 2 }}>
          Nothing here is {chosen?.label.toLowerCase()}.
        </Typography>
      )}
      {panel.colorScheme && <ColorSchemeControl />}
      {panel.footer && <Box sx={{ p: 2 }}>{panel.footer}</Box>}
    </Stack>
  );
}

type SearchDialogProps = {
  open: boolean;
  sections: AppShellSection[];
  /** Fills the screen, on phones. */
  fullScreen: boolean;
  onClose: () => void;
  onChoose: (page: string, section: string) => void;
  /** The app's results beyond the pages, listed after the page matches. */
  onSearch?: (term: string) => AppShellSearchResult[];
  /** Closes the dialog, then opens the result. */
  onChooseResult: (choose: () => void) => void;
  /** The field's label. */
  label: string;
};

/** How many results there are, in words: "3 pages", "1 page · 2 files". */
function resultCount(pages: number, others: number) {
  const count = new Intl.NumberFormat();
  const one = (n: number) => new Intl.PluralRules().select(n) === 'one';
  return [pages ? `${count.format(pages)} ${one(pages) ? 'page' : 'pages'}` : '', others ? `${count.format(others)} ${one(others) ? 'result' : 'results'}` : '']
    .filter(Boolean)
    .join(' · ');
}

/**
 * Searches the pages of every section, from any page: the same dialog on wide screens and phones. With `onSearch`,
 * the app's own results (files at any building, records) list after the pages, each saying where it is.
 */
function SearchDialog({ open, sections, fullScreen, onClose, onChoose, onSearch, onChooseResult, label }: SearchDialogProps) {
  const [query, setQuery] = useState('');
  const titleId = useId();
  const term = query.trim().toLowerCase();
  const results = term
    ? sections.flatMap((section) =>
        (section.panel ? panelItems(section.panel) : [])
          .filter((item) => item.label.toLowerCase().includes(term))
          .map((item) => ({ section, item })),
      )
    : [];
  const extra = term && onSearch ? onSearch(term) : [];
  const total = results.length + extra.length;
  // With grouped results, each group lists under its heading, and the pages first under Pages.
  const grouped = extra.some((result) => result.group);
  const heading = (label: string) => (
    <ListSubheader key={`group:${label}`} disableSticky sx={{ bgcolor: 'transparent', px: 2, lineHeight: (t) => t.spacing(4) }}>
      {label}
    </ListSubheader>
  );
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      aria-labelledby={titleId}
      slotProps={{
        transition: { onExited: () => setQuery('') },
        // Pinned near the top on wide screens, so it doesn't jump as the results change.
        paper: { sx: { overscrollBehavior: 'contain', ...(!fullScreen && { alignSelf: 'flex-start', mt: 10 }) } },
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 1, pl: 3 }}>
        <Typography id={titleId} variant="h5" component="h2" sx={{ flex: 1 }}>
          Search
        </Typography>
        <IconButton aria-label="Close Search" onClick={onClose}>
          <Icon name="close" />
        </IconButton>
      </Stack>
      <Box sx={{ px: 3, pb: 1 }}>
        <TextField
          autoFocus
          fullWidth
          label={label}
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
      </Box>
      <Typography role="status" variant="body2" color="textSecondary" sx={{ px: 3, py: 1 }}>
        {!term
          ? onSearch
            ? 'Find a page in any section, or a file at any building.'
            : 'Find a page in any section.'
          : total === 0
            ? `Nothing matches “${query.trim()}”.`
            : resultCount(results.length, extra.length)}
      </Typography>
      <List aria-label="Results" sx={{ minHeight: 0, overflowY: 'auto', px: 1, pt: 0, pb: 2 }}>
        {grouped && results.length > 0 && heading('Pages')}
        {results.map(({ section, item }) => (
          <ListItem key={`${section.id}:${item.id}`} disablePadding>
            <ListItemButton
              onClick={rowClick(item.href, () => onChoose(item.id, section.id))}
              {...(item.href ? { component: 'a', href: item.href } : {})}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Icon name={item.icon} />
              </ListItemIcon>
              <ListItemText primary={item.label} secondary={section.label} />
            </ListItemButton>
          </ListItem>
        ))}
        {extra.flatMap((result, index) => [
          ...(result.group && result.group !== extra[index - 1]?.group ? [heading(result.group)] : []),
          <ListItem key={`result:${result.id}`} disablePadding>
            <ListItemButton onClick={() => onChooseResult(result.onChoose)} sx={{ borderRadius: 1 }}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Icon name={result.icon} />
              </ListItemIcon>
              <ListItemText primary={result.label} secondary={result.detail} />
            </ListItemButton>
          </ListItem>,
        ])}
      </List>
    </Dialog>
  );
}

// Text only, so the three fit the panel at its narrowest (220px).
const schemes = [
  { value: 'system', label: 'System', icon: 'desktop_windows' },
  { value: 'light', label: 'Light', icon: 'light_mode' },
  { value: 'dark', label: 'Dark', icon: 'dark_mode' },
] as const;

/** System, Light or Dark, through MUI's color scheme: icons with their names in tooltips. */
function ColorSchemeControl() {
  const { mode, setMode } = useColorScheme();
  const labelId = useId();
  return (
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, p: 2 }}>
      <Typography id={labelId} variant="body2" color="textSecondary">
        Appearance
      </Typography>
      <ToggleButtonGroup
        value={mode ?? 'system'}
        exclusive
        aria-labelledby={labelId}
        onChange={(_, value: (typeof schemes)[number]['value'] | null) => value && setMode(value)}
      >
        {schemes.map((scheme) => (
          <Tooltip key={scheme.value} title={scheme.label}>
            <ToggleButton value={scheme.value} aria-label={scheme.label}>
              <Icon name={scheme.icon} />
            </ToggleButton>
          </Tooltip>
        ))}
      </ToggleButtonGroup>
    </Stack>
  );
}

/** Every page in a panel: its own, then each part's. */
const panelItems = (panel: AppShellPanel) => [...(panel.topItems ?? []), ...panel.items, ...(panel.groups ?? []).flatMap((group) => group.items)];

const hasPanel = (section?: AppShellSection): section is AppShellSection & { panel: AppShellPanel } =>
  Boolean(section?.panel);
const hasPopover = (section?: AppShellSection): section is AppShellSection & { popover: (close: () => void) => ReactNode } =>
  Boolean(section?.popover);

/** Jumps past the navigation to the page; shown only while focused. */
const skipLink = (
  <Button
    href="#main"
    variant="contained"
    sx={{
      position: 'fixed',
      top: (t) => t.spacing(1),
      left: (t) => t.spacing(1),
      zIndex: 'tooltip',
      transform: 'translateY(-200%)',
      '&:focus-visible': { transform: 'none' },
    }}
  >
    Skip to Content
  </Button>
);

/** A section's avatar or icon. */
function SectionGlyph({ section }: { section: AppShellSection }) {
  return section.initials !== undefined ? (
    <Avatar
      sx={{ width: 32, height: 32, bgcolor: 'info.main', color: 'info.contrastText', typography: 'caption' }}
    >
      {section.initials}
    </Avatar>
  ) : section.missing ? (
    // A section the account doesn't have: the circled plus in the disabled color, quieter than the sections it has.
    // The bare plus (`add`) stays Create.
    <Icon name="add_circle" sx={{ color: 'text.disabled' }} />
  ) : (
    <Icon name={section.icon} />
  );
}

/** The side column as a bottom sheet, on phones. */
function AsideSheet({
  open,
  label,
  onClose,
  children,
}: {
  open: boolean;
  label: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          'aria-label': label,
          sx: {
            height: '80dvh',
            borderRadius: 'calc(2 * var(--mui-shape-borderRadius)) calc(2 * var(--mui-shape-borderRadius)) 0 0',
            // Clear of the home indicator, and scrolling to its end doesn't scroll the page behind.
            pb: 'env(safe-area-inset-bottom)',
            overscrollBehavior: 'contain',
          },
        },
      }}
    >
      {children}
    </Drawer>
  );
}

/**
 * A layer (menu, drawer) that takes a step in the browser's history while it's open, so the browser's
 * Back button or back swipe closes it rather than leaving the page. `hide` steps back out of history
 * first, then runs `then` (a navigation), so the app's own history entry lands after the layer's is gone.
 */
function useBackToClose() {
  const [open, setOpen] = useState(false);
  const pushed = useRef(false);
  const then = useRef<(() => void) | undefined>(undefined);
  // Marks this layer's history entry, so closing a layer opened over it (Back lands on this entry) leaves it open.
  const token = useId();
  useEffect(() => {
    if (!open) return;
    const onPop = (event: PopStateEvent) => {
      if ((event.state as { appShellLayer?: string } | null)?.appShellLayer === token) return;
      pushed.current = false;
      setOpen(false);
      const next = then.current;
      then.current = undefined;
      next?.();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [open, token]);
  const show = () => {
    window.history.pushState({ appShellLayer: token }, '');
    pushed.current = true;
    setOpen(true);
  };
  const hide = (next?: () => void) => {
    if (pushed.current) {
      then.current = next;
      window.history.back();
    } else {
      setOpen(false);
      next?.();
    }
  };
  return [open, show, hide] as const;
}

/** A company's initials: the first letters of its first two words. */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

/**
 * A company's mark on a white tile, fitted edge to edge inside a `divider` border (marks are drawn for white), or its
 * initials without one. A company with a mark for dark surfaces shows it in the dark scheme, on black: both are drawn,
 * and the scheme shows one.
 */
function CompanyMark({ company, size }: { company: AppShellCompany; size: number }) {
  const tile = {
    width: size,
    height: size,
    bgcolor: 'common.white',
    borderRadius: 1,
    border: 1,
    borderColor: 'divider',
    boxSizing: 'border-box',
    '& img': { objectFit: 'contain' },
  } as const;
  return company.logo && company.logoDark ? (
    <>
      <Avatar variant="rounded" src={company.logo} alt="" sx={(theme) => ({ ...tile, ...theme.applyStyles('dark', { display: 'none' }) })} />
      <Avatar
        variant="rounded"
        src={company.logoDark}
        alt=""
        sx={(theme) => ({ ...tile, bgcolor: 'common.black', display: 'none', ...theme.applyStyles('dark', { display: 'flex' }) })}
      />
    </>
  ) : company.logo ? (
    <Avatar variant="rounded" src={company.logo} alt="" sx={tile} />
  ) : (
    // Decorative: the company's name is always beside it or in its control's name.
    <Avatar
      aria-hidden
      variant="rounded"
      sx={{
        width: size,
        height: size,
        bgcolor: 'background.level4',
        color: 'text.primary',
        typography: 'caption',
        borderRadius: 1,
      }}
    >
      {initialsOf(company.name)}
    </Avatar>
  );
}

type CompanyMenuProps = {
  anchorEl: HTMLElement | null;
  open: boolean;
  company: AppShellCompany;
  companies: AppShellCompany[];
  /** Opens beside the rail on wide screens, above the button in the phone menu. */
  placement: 'right' | 'top';
  onClose: () => void;
  onChoose: (company: string) => void;
  /** Adds the Add Company row at the foot. */
  onAdd?: () => void;
};

/** The companies the person belongs to, each with its mark, the current one checked, and an optional Add Company row. */
function CompanyMenu({ anchorEl, open, company, companies, placement, onClose, onChoose, onAdd }: CompanyMenuProps) {
  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={
        placement === 'right' ? { vertical: 'top', horizontal: 'right' } : { vertical: 'top', horizontal: 'left' }
      }
      transformOrigin={
        placement === 'right' ? { vertical: 'top', horizontal: 'left' } : { vertical: 'bottom', horizontal: 'left' }
      }
      slotProps={{
        paper: {
          sx: {
            minWidth: 280,
            maxHeight: '70dvh',
            overscrollBehavior: 'contain',
            ...(placement === 'right' && { ml: 1 }),
          },
        },
        list: { 'aria-label': 'Switch Company' },
      }}
    >
      {companies.map((item) => (
        <MenuItem
          key={item.id}
          // One of a set, so the current company is announced as checked, not only shown with a check.
          role="menuitemradio"
          aria-checked={item.id === company.id}
          selected={item.id === company.id}
          onClick={() => onChoose(item.id)}
        >
          <ListItemIcon>
            <CompanyMark company={item} size={32} />
          </ListItemIcon>
          <ListItemText primary={item.name} secondary={item.detail} />
          {item.id === company.id && <Icon name="check" sx={{ ml: 1 }} />}
        </MenuItem>
      ))}
      {onAdd && <Divider />}
      {onAdd && (
        <MenuItem onClick={onAdd}>
          <ListItemIcon>
            <Icon name="add" />
          </ListItemIcon>
          <ListItemText primary="Add Company" />
        </MenuItem>
      )}
    </Menu>
  );
}

/**
 * The app-wide search as a field in the header, between the scope and the page controls. It opens the Search dialog the
 * rail's button opens, so it is read-only, as a filter's field is. It gives way to the scope and the page controls on a
 * page narrower than `md`; the rail's button is always there.
 */
function HeaderSearch({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  return (
    <TextField
      placeholder="Search"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
          event.preventDefault();
          onOpen();
        }
      }}
      slotProps={{
        input: {
          readOnly: true,
          endAdornment: (
            <InputAdornment position="end">
              <Icon name="search" />
            </InputAdornment>
          ),
          sx: { cursor: 'pointer', bgcolor: 'background.level1' },
        },
        htmlInput: { role: 'combobox', 'aria-label': 'Search', 'aria-haspopup': 'dialog', 'aria-expanded': open, sx: { cursor: 'pointer' } },
      }}
      sx={{ alignSelf: 'center', flexShrink: 0, width: (theme) => theme.spacing(36) }}
    />
  );
}

type PhoneShellProps = Pick<
  AppShellProps,
  | 'company'
  | 'sections'
  | 'section'
  | 'page'
  | 'headerStart'
  | 'headerEnd'
  | 'headerBelow'
  | 'aside'
  | 'asideOpen'
  | 'asideLabel'
  | 'onAsideClose'
  | 'onSectionChange'
  | 'onPageChange'
  | 'onCompanyChange'
  | 'onAddCompany'
  | 'onSearch'
  | 'detail'
  | 'children'
> & { asideLabel: string; asideOpen: boolean; companies: AppShellCompany[]; detailLabel: string; searchLabel: string };

/**
 * The shell below the `md` breakpoint, built for a phone's browser. The page scrolls the document, so the
 * browser's toolbars can shrink, under a sticky header: the menu button, the scope (`headerStart`) and
 * page-wide actions. The menu is one column that drills from the sections to a
 * section's pages, with My account and the company pinned at its foot. Nothing is pinned to the bottom of
 * the page, where Safari keeps its own toolbar.
 */
function PhoneShell({
  company,
  sections,
  section,
  page,
  headerStart,
  headerEnd,
  headerBelow,
  aside,
  asideOpen,
  asideLabel,
  onAsideClose,
  onSectionChange,
  onPageChange,
  companies,
  onCompanyChange,
  onAddCompany,
  onSearch,
  searchLabel,
  detail,
  detailLabel,
  children,
}: PhoneShellProps) {
  const [menuOpen, showMenu, hideMenu] = useBackToClose();
  const [companiesOpen, showCompanies, hideCompanies] = useBackToClose();
  const [searchOpen, showSearch, hideSearch] = useBackToClose();
  const [companyButton, setCompanyButton] = useState<HTMLElement | null>(null);
  // The section whose pages the menu shows; `null` shows the sections.
  const [level, setLevel] = useState<string | null>(null);
  const { measure: measureContent, provide: provideContent } = useContentWidth<HTMLElement>();
  const { measure: measureHeader, height: headerHeight } = useElementHeight<HTMLElement>();

  const current = sections.find((item) => item.id === section);
  const account = sections.find((item) => item.initials !== undefined);
  // Notifications and the like lead the menu; My account is pinned at its foot with the company.
  const menuSections = [
    ...sections.filter((item) => item.placement === 'end' && item.initials === undefined),
    ...sections.filter((item) => item.placement !== 'end'),
  ].filter((item) => !item.hideOnPhone);
  const levelSection = sections.find((item) => item.id === level);
  const news = sections.filter((item) => item.count).map((item) => item.badge ?? `${item.label}, ${item.count}`);
  const menuLabel = ['Open Menu', ...news].join(', ');

  // Which way the last drill went, so the new level slides in from that side; `null` when the menu opens.
  const [direction, setDirection] = useState<'in' | 'out' | null>(null);
  const { duration } = useTheme().transitions;
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const drill = (id: string | null) => {
    setDirection(id ? 'in' : 'out');
    setLevel(id);
  };

  const openMenu = () => {
    setDirection(null);
    setLevel(hasPanel(current) ? section : null);
    showMenu();
  };

  const menuHeader = (heading: string, back?: () => void) => (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 1, pl: back ? 1 : 2 }}>
      {back && (
        <IconButton aria-label="All Sections" onClick={back}>
          <Icon name="chevron_left" />
        </IconButton>
      )}
      <Typography variant="h5" component="h2" noWrap sx={{ flex: 1 }}>
        {heading}
      </Typography>
      {/* Search sits in the menu's header, as it does in the panel's on wide screens, leaving the top bar to the scope. */}
      <IconButton aria-label="Search" onClick={() => hideMenu(showSearch)}>
        <Icon name="search" />
      </IconButton>
      <IconButton aria-label="Close Menu" onClick={() => hideMenu()}>
        <Icon name="close" />
      </IconButton>
    </Stack>
  );

  // My account and the company stay at the foot of the menu on both levels, however long the list above.
  const menuFooter = (
    <Stack sx={{ gap: 1, p: 1, pb: 2, borderTop: 1, borderColor: 'divider' }}>
      {account && account.id !== level && (
        <List disablePadding>
          <ListItem disablePadding>
            <ListItemButton
              selected={account.id === section}
              aria-current={account.id === section ? 'page' : undefined}
              onClick={() => (hasPanel(account) ? drill(account.id) : hideMenu(() => onSectionChange?.(account.id)))}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon sx={{ minWidth: 44 }}>
                <SectionGlyph section={account} />
              </ListItemIcon>
              <ListItemText primary={account.label} secondary={account.badge} />
              {hasPanel(account) && <Icon name="chevron_right" color="action" />}
            </ListItemButton>
          </ListItem>
        </List>
      )}
      {/* The same control as the rail's company button, whatever the count: the company's mark and name. */}
      <Button
        ref={setCompanyButton}
        variant="outlined"
        startIcon={<CompanyMark company={company} size={24} />}
        endIcon={<Icon name="unfold_more" />}
        aria-label={`Switch Company: ${company.name}`}
        aria-haspopup="menu"
        aria-expanded={companiesOpen}
        onClick={showCompanies}
        sx={{ mx: 1, justifyContent: 'flex-start' }}
      >
        <Box
          component="span"
          sx={{
            flex: 1,
            minWidth: 0,
            textAlign: 'start',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {company.name}
        </Box>
      </Button>
    </Stack>
  );

  const sectionsView = (
    <>
      <List sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 1, py: 0 }}>
        {menuSections.map((item) => (
          <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              selected={item.id === section}
              aria-current={item.id === section ? 'page' : undefined}
              onClick={() => (hasPanel(item) || hasPopover(item) ? drill(item.id) : hideMenu(() => onSectionChange?.(item.id)))}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <SectionGlyph section={item} />
              </ListItemIcon>
              <ListItemText primary={item.label} secondary={item.missing ? undefined : item.badge} />
              {(hasPanel(item) || hasPopover(item)) && <Icon name="chevron_right" color="action" />}
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </>
  );

  const menuRow = (item: AppShellPanelItem) => {
    const selected = levelSection?.id === section && item.id === page;
    return (
      <ListItem key={item.id} disablePadding {...rowItemProps(item)}>
        <ListItemButton
          selected={selected}
          aria-current={selected ? 'page' : undefined}
          onClick={rowClick(item.href, () => hideMenu(() => levelSection && onPageChange?.(item.id, levelSection.id)))}
          {...(item.href ? { component: 'a', href: item.href } : {})}
          sx={{ borderRadius: 1 }}
        >
          <PageRow item={item} tooltips={false} />
        </ListItemButton>
      </ListItem>
    );
  };

  const pagesView = hasPanel(levelSection) && (
    <>
      <List sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 1, py: 0 }}>
        {levelSection.panel.topItems?.map(menuRow)}
        {levelSection.panel.items.map(menuRow)}
        {/* A part's label, without its plus or its collapse; a part with nothing in it is left out, since it would be a bare label. */}
        {(levelSection.panel.groups ?? [])
          .filter((group) => group.items.length > 0)
          .map((group, index) => (
            <li key={group.id}>
              {levelSection.panel.dividers && !group.label && (index > 0 || levelSection.panel.items.length > 0 || Boolean(levelSection.panel.topItems?.length)) && (
                <Divider component="div" aria-hidden sx={{ mx: -1, mt: 0.5, mb: 1 }} />
              )}
              <List
                disablePadding
                subheader={
                  group.label ? (
                    <ListSubheader component="div" disableSticky sx={{ bgcolor: 'transparent' }}>
                      {group.label}
                    </ListSubheader>
                  ) : undefined
                }
              >
                {group.items.map(menuRow)}
              </List>
            </li>
          ))}
      </List>
      {levelSection.panel.colorScheme && <ColorSchemeControl />}
      {levelSection.panel.footer && <Box sx={{ p: 2 }}>{levelSection.panel.footer}</Box>}
    </>
  );

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.level2' }}>
      {skipLink}
      <AppBar
        ref={measureHeader}
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ top: 0, bgcolor: 'background.level2' }}
      >
        {/* 56px with a divider under it, as on wide screens; the scope is flush between dividers. The icon buttons at either
            end sit 8px in, so their glyphs stay on the content's 16px edge. */}
        <Toolbar
          disableGutters
          sx={{ gap: 1, px: 1, minHeight: (t) => ({ xs: t.spacing(7) }), alignItems: 'stretch', borderBottom: 1, borderColor: 'divider' }}
        >
          <IconButton aria-label={menuLabel} onClick={openMenu} sx={{ alignSelf: 'center' }}>
            <Badge variant="dot" color="secondary" invisible={!news.length}>
              <Icon name="menu" />
            </Badge>
          </IconButton>
          {/* The scope fills the header between the two buttons. The menu opens on the section's pages, and each page names itself. */}
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              ...(headerStart && { borderLeft: 1, borderColor: 'divider' }),
              '& > *': { flex: 1, minWidth: 0 },
            }}
          >
            {headerStart}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>{headerEnd}</Box>
        </Toolbar>
        {headerBelow}
      </AppBar>
      <Box
        ref={measureContent}
        component="main"
        id="main"
        tabIndex={-1}
        sx={{ p: 2, pb: 'calc(var(--mui-spacing) * 2 + env(safe-area-inset-bottom))', outline: 'none' }}
      >
        {provideContent(<PageScrollProvider value={{ root: null, top: `${headerHeight}px`, edge: headerHeight, inset: 2 }}>{children}</PageScrollProvider>)}
      </Box>
      <Drawer
        open={menuOpen}
        onClose={() => hideMenu()}
        slotProps={{
          paper: {
            'aria-label': 'Menu',
            sx: { width: 'min(320px, calc(100vw - 56px))', height: '100dvh', overscrollBehavior: 'contain' },
          },
        }}
      >
        <Stack
          component="nav"
          aria-label="Menu"
          sx={{ height: '100%', minHeight: 0, pb: 'env(safe-area-inset-bottom)' }}
        >
          {/* The header changes in place; only the list between it and the footer slides. */}
          {hasPanel(levelSection) || hasPopover(levelSection)
            ? menuHeader(levelSection.label, () => drill(null))
            : menuHeader('Menu')}
          {/* Drilling in slides the new level in from the right, going back from the left. */}
          <Box ref={setViewport} sx={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <Slide
              key={level ?? 'sections'}
              in
              appear={direction !== null}
              direction={direction === 'out' ? 'right' : 'left'}
              container={viewport}
              timeout={{ enter: duration.standard }}
            >
              <Stack sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
                {hasPopover(levelSection) ? levelSection.popover(() => hideMenu()) : hasPanel(levelSection) ? pagesView : sectionsView}
              </Stack>
            </Slide>
          </Box>
          {menuFooter}
        </Stack>
      </Drawer>
      <SearchDialog
        open={searchOpen}
        sections={sections.filter((item) => !item.hideOnPhone)}
        fullScreen
        onClose={() => hideSearch()}
        onChoose={(id, sectionId) => hideSearch(() => onPageChange?.(id, sectionId))}
        onSearch={onSearch}
        onChooseResult={(choose) => hideSearch(choose)}
        label={searchLabel}
      />
      <CompanyMenu
        anchorEl={companyButton}
        open={companiesOpen}
        company={company}
        companies={companies}
        placement="top"
        onClose={() => hideCompanies()}
        onChoose={(id) =>
          // Out of the company menu, then out of the menu, then switch.
          hideCompanies(() => hideMenu(() => id !== company.id && onCompanyChange?.(id)))
        }
        onAdd={onAddCompany && (() => hideCompanies(() => hideMenu(onAddCompany)))}
      />
      {aside && (
        <AsideSheet open={asideOpen} label={asideLabel} onClose={onAsideClose}>
          {aside}
        </AsideSheet>
      )}
      {detail && (
        // The record on a phone: a full-screen sheet over the page and the aside's sheet, with nothing rounded at the screen's edges.
        <Paper
          component="aside"
          elevation={2}
          square
          aria-label={detailLabel}
          sx={{ position: 'fixed', inset: 0, zIndex: 'modal', display: 'flex', overflow: 'hidden', pb: 'env(safe-area-inset-bottom)' }}
        >
          {detail}
        </Paper>
      )}
    </Box>
  );
}

/** A section's popover content, handed the function that closes it. */
function PopoverContent({ section, close }: { section: AppShellSection & { popover: (close: () => void) => ReactNode }; close: () => void }) {
  return section.popover(close);
}

/** The window margin the floating aside never crosses while it's dragged. */
const floatEdge = 8;
/** Where the floating aside sits until it's moved: 16px from the window's right and bottom edges. */
const floatHome: AppShellAsidePosition = { right: 16, bottom: 16 };
/** The smallest the floating aside gets: room for its header, a message or two and its message box. */
const minFloatSize: AppShellAsideSize = { width: 280, height: 320 };
/** How far the pointer moves before a press on an edge becomes a resize, so a click on an edge does nothing. */
const resizeThreshold = 3;
const within = (value: number, min: number, max: number) => Math.round(Math.min(Math.max(value, min), Math.max(min, max)));

/** The edge or corner the floating aside is resized from, by compass point: `n` is the top edge, `sw` the bottom left corner. */
type FloatEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
type FloatBox = AppShellAsideSize & AppShellAsidePosition;

const isDragHandle = (target: EventTarget) => {
  const element = target as HTMLElement;
  return (
    Boolean(element.closest?.('[data-drag-handle]')) &&
    !element.closest('button, a, input, textarea, [role="button"], [role="menuitem"]')
  );
};

/**
 * Drags the floating aside. Its content marks the drag area with `data-drag-handle` (its header); a press there, away
 * from its buttons, moves the panel with the pointer, kept 8px inside the window, and where it's let go is kept and
 * handed to `onChange`. A double-click on the handle puts it back in the corner. The position is measured from the
 * window's right and bottom edges, so it stays in its corner as the window resizes, and is clamped again when it does.
 */
function useFloatingDrag(
  initial: AppShellAsidePosition | null | undefined,
  onChange: ((position: AppShellAsidePosition | null) => void) | undefined,
  enabled: boolean,
  initialSize: AppShellAsideSize | null | undefined,
  onSizeChange: ((size: AppShellAsideSize | null) => void) | undefined,
) {
  // The panel, kept in state (a callback ref) so its size can be watched; the window's size, so a resize clamps again.
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [position, setPosition] = useState<AppShellAsidePosition | null>(initial ?? null);
  const [live, setLive] = useState<AppShellAsidePosition | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const onResize = () => setView({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [enabled]);
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(() => setSize({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  const clamp = (p: AppShellAsidePosition, within = view, box = size): AppShellAsidePosition => ({
    right: Math.round(
      Math.min(Math.max(p.right, floatEdge), Math.max(floatEdge, within.width - box.width - floatEdge)),
    ),
    bottom: Math.round(
      Math.min(Math.max(p.bottom, floatEdge), Math.max(floatEdge, within.height - box.height - floatEdge)),
    ),
  });

  const current = live ?? (position ? clamp(position) : floatHome);
  const settle = (next: AppShellAsidePosition | null) => {
    setPosition(next);
    onChange?.(next);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || !isDragHandle(event.target)) return;
    event.preventDefault();
    const start = { x: event.clientX, y: event.clientY, ...current };
    const box = { width: event.currentTarget.clientWidth, height: event.currentTarget.clientHeight };
    let last: AppShellAsidePosition | null = null;
    const move = (e: globalThis.PointerEvent) => {
      last = clamp(
        { right: start.right - (e.clientX - start.x), bottom: start.bottom - (e.clientY - start.y) },
        { width: window.innerWidth, height: window.innerHeight },
        box,
      );
      setLive(last);
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      setLive(null);
      if (last) settle(last);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  // The size it was resized to, apart from the docked column's width, and the size while an edge is dragged.
  const [savedSize, setSavedSize] = useState<AppShellAsideSize | null>(initialSize ?? null);
  const [liveSize, setLiveSize] = useState<AppShellAsideSize | null>(null);
  const settleSize = (next: AppShellAsideSize | null) => {
    setSavedSize(next);
    onSizeChange?.(next);
  };

  const onDoubleClick = (event: MouseEvent) => {
    if (!isDragHandle(event.target)) return;
    settle(null);
    settleSize(null);
  };

  /** The panel's box as a resize starts: its size as drawn, at its place. */
  const box = (): FloatBox => ({
    width: element?.offsetWidth ?? minFloatSize.width,
    height: element?.offsetHeight ?? minFloatSize.height,
    ...current,
  });
  /** The box after its `from` edge has moved by `dx`, `dy`: the opposite edge stays put, and it keeps inside the window. */
  const resized = (from: FloatEdge, start: FloatBox, dx: number, dy: number): FloatBox => {
    const next = { ...start };
    if (from.includes('w')) next.width = within(start.width - dx, minFloatSize.width, window.innerWidth - start.right - floatEdge);
    if (from.includes('e')) {
      next.right = within(start.right - dx, floatEdge, start.right + start.width - minFloatSize.width);
      next.width = start.width + start.right - next.right;
    }
    if (from.includes('n')) next.height = within(start.height - dy, minFloatSize.height, window.innerHeight - start.bottom - floatEdge);
    if (from.includes('s')) {
      next.bottom = within(start.bottom - dy, floatEdge, start.bottom + start.height - minFloatSize.height);
      next.height = start.height + start.bottom - next.bottom;
    }
    return next;
  };
  const commit = (start: FloatBox, next: FloatBox) => {
    settleSize({ width: next.width, height: next.height });
    // A right or bottom edge moves the place it's measured from, so the opposite edge stays.
    if (next.right !== start.right || next.bottom !== start.bottom) settle({ right: next.right, bottom: next.bottom });
  };

  /** The props of the handle on one edge or corner. An edge takes the keyboard too (8px, 40px with Shift); a corner is the pointer's alone. */
  const resizeHandle = (from: FloatEdge) => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const start = box();
      const origin = { x: event.clientX, y: event.clientY };
      let last: FloatBox | null = null;
      const move = (e: globalThis.PointerEvent) => {
        const dx = e.clientX - origin.x;
        const dy = e.clientY - origin.y;
        if (!last && Math.abs(dx) < resizeThreshold && Math.abs(dy) < resizeThreshold) return;
        last = resized(from, start, dx, dy);
        setLiveSize({ width: last.width, height: last.height });
        setLive({ right: last.right, bottom: last.bottom });
      };
      const end = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        setLiveSize(null);
        setLive(null);
        if (last) commit(start, last);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const step = event.shiftKey ? 40 : 8;
      const dx = from === 'e' || from === 'w' ? ({ ArrowLeft: -step, ArrowRight: step } as Record<string, number>)[event.key] : undefined;
      const dy = from === 'n' || from === 's' ? ({ ArrowUp: -step, ArrowDown: step } as Record<string, number>)[event.key] : undefined;
      if (dx === undefined && dy === undefined) return;
      event.preventDefault();
      const start = box();
      commit(start, resized(from, start, dx ?? 0, dy ?? 0));
    };
    return { onPointerDown, onKeyDown };
  };

  // A saved size is drawn inside the window as it is now, so a smaller window never leaves the panel past its edge.
  const drawnSize =
    liveSize ??
    (savedSize
      ? {
          width: within(savedSize.width, minFloatSize.width, view.width - 2 * floatEdge),
          height: within(savedSize.height, minFloatSize.height, view.height - 2 * floatEdge),
        }
      : null);

  return {
    ref: setElement,
    position: current,
    size: drawnSize,
    measured: size,
    dragging: live !== null && liveSize === null,
    resizing: liveSize !== null,
    handlers: { onPointerDown, onDoubleClick },
    resizeHandle,
  };
}

/** Where each of the floating aside's resize handles sits: a strip along an edge, or a square on a corner. */
const floatEdges: { from: FloatEdge; cursor: string; name?: string; sx: object }[] = [
  { from: 'n', name: 'Top', cursor: 'ns-resize', sx: { top: -4, left: 8, right: 8, height: 6 } },
  { from: 's', name: 'Bottom', cursor: 'ns-resize', sx: { bottom: -4, left: 8, right: 8, height: 6 } },
  { from: 'w', name: 'Left', cursor: 'ew-resize', sx: { left: -4, top: 8, bottom: 8, width: 6 } },
  { from: 'e', name: 'Right', cursor: 'ew-resize', sx: { right: -4, top: 8, bottom: 8, width: 6 } },
  { from: 'nw', cursor: 'nwse-resize', sx: { top: -4, left: -4, width: 12, height: 12 } },
  { from: 'ne', cursor: 'nesw-resize', sx: { top: -4, right: -4, width: 12, height: 12 } },
  { from: 'sw', cursor: 'nesw-resize', sx: { bottom: -4, left: -4, width: 12, height: 12 } },
  { from: 'se', cursor: 'nwse-resize', sx: { bottom: -4, right: -4, width: 12, height: 12 } },
];

/**
 * The floating aside's resize handles: a strip on each edge and a square on each corner, 4px outside its border and 2px
 * in, so nothing inside it (its header, scrollbar or send button) is under one. An edge is a `separator` the arrow keys
 * move, as the column edges are; the corners are the pointer's.
 */
function FloatResizeHandles({
  label,
  size,
  handle,
}: {
  label: string;
  size: AppShellAsideSize;
  handle: (from: FloatEdge) => { onPointerDown: (event: PointerEvent) => void; onKeyDown: (event: KeyboardEvent) => void };
}) {
  return (
    <>
      {floatEdges.map(({ from, name, cursor, sx }) => {
        const upright = from === 'w' || from === 'e';
        const props = handle(from);
        return (
          <Box
            key={from}
            {...(name
              ? {
                  role: 'separator',
                  tabIndex: 0,
                  'aria-label': `Resize ${label} from the ${name}`,
                  // A separator's orientation is its line's: the left and right edges are vertical lines.
                  'aria-orientation': upright ? ('vertical' as const) : ('horizontal' as const),
                  'aria-valuenow': upright ? size.width : size.height,
                  'aria-valuemin': upright ? minFloatSize.width : minFloatSize.height,
                  onKeyDown: props.onKeyDown,
                }
              : { 'aria-hidden': true })}
            onPointerDown={props.onPointerDown}
            sx={{
              position: 'absolute',
              cursor,
              touchAction: 'none',
              outline: 'none',
              borderRadius: 1,
              '&:focus-visible': { bgcolor: 'primary.main' },
              ...sx,
            }}
          />
        );
      })}
    </>
  );
}

type ResizeEdgeProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Which side of the line the page is on: the 24px hit area sits mostly over the page's padding, not the column's rows. */
  page: 'left' | 'right';
  onResize: (width: number) => void;
  /** The width for a pointer at `clientX` while the edge is dragged. */
  widthAt: (clientX: number) => number | undefined;
};

/**
 * A column's resize edge: a 1px line the pointer drags, and a focusable `separator` the arrow keys move by 8px (Home
 * and End to its limits). Hovered, focused or dragged, it takes the primary color, softened at both ends to halfway
 * toward the divider, so it reads as a handle without a hard-edged bar.
 */
function ResizeEdge({ label, value, min, max, page, onResize, widthAt }: ResizeEdgeProps) {
  const onKey = (event: KeyboardEvent) => {
    const toward = page === 'right' ? 1 : -1;
    const step = { ArrowLeft: -8 * toward, ArrowRight: 8 * toward }[event.key];
    if (step) {
      event.preventDefault();
      onResize(value + step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      onResize(min);
    } else if (event.key === 'End') {
      event.preventDefault();
      onResize(max);
    }
  };
  const onMove = (event: PointerEvent) => {
    const width = widthAt(event.clientX);
    if (width !== undefined && event.currentTarget.hasPointerCapture(event.pointerId)) onResize(width);
  };
  return (
    <Box
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      onKeyDown={onKey}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={onMove}
      sx={{
        position: 'relative',
        width: '1px',
        flexShrink: 0,
        bgcolor: 'divider',
        cursor: 'col-resize',
        touchAction: 'none',
        outline: 'none',
        '&::after': {
          content: '""',
          position: 'absolute',
          insetBlock: 0,
          zIndex: 1,
          ...(page === 'right' ? { left: -4, right: -19 } : { left: -19, right: -4 }),
        },
        '&:hover, &:focus-visible, &:active': {
          backgroundImage:
            'linear-gradient(to bottom, color-mix(in srgb, var(--mui-palette-primary-main) 50%, var(--mui-palette-divider)), var(--mui-palette-primary-main) 30%, var(--mui-palette-primary-main) 70%, color-mix(in srgb, var(--mui-palette-primary-main) 50%, var(--mui-palette-divider)))',
        },
      }}
    />
  );
}

/**
 * The frame every Enertiv page sits in. On wide screens: a rail of top-level sections down the left,
 * with the company switcher at the top and any `end` sections (Notifications, My account) at the
 * bottom; a section panel listing the current section's pages, with an optional filter, which
 * resizes and undocks; a header for the scope and page-wide actions; the page in `main`; and an
 * optional side column for the assistant. Undocked, the panel floats inside the frame for whichever
 * rail item is hovered, so another section's pages are one move away. A Search button beside the
 * panel's toggle, on every page, opens one search dialog that finds a page in any section. Below the
 * `md` breakpoint it switches to a layout for a phone's browser: the document scrolls under a sticky
 * header that holds the scope, and the menu button opens a one-column
 * menu that slides between the sections and a section's pages, with My account and the company
 * pinned at its foot, and the side column opens as a bottom sheet. It holds no routes: it
 * reports choices through its callbacks, and items with an `href` render as links.
 *
 * @summary The app frame: section rail, dockable section panel, header and main area; a drill-down menu on phones.
 * @import import { AppShell } from 'src/components/AppShell';
 */
export function AppShell({
  company,
  companies = [company],
  sections,
  section,
  page,
  headerStart,
  headerEnd,
  headerBelow,
  aside,
  asideOpen = false,
  asideLabel = 'Side Panel',
  onAsideClose,
  asideDocked = true,
  defaultAsideWidth = 344,
  onAsideWidthChange,
  defaultAsidePosition = null,
  onAsidePositionChange,
  defaultAsideFloatSize = null,
  onAsideFloatSizeChange,
  hideHeader = false,
  loading = false,
  defaultPanelOpen = true,
  onPanelOpenChange,
  defaultPanelWidth = 256,
  onPanelWidthChange,
  onSectionChange,
  onPageChange,
  onCompanyChange,
  onAddCompany,
  onSearch,
  searchLabel = onSearch ? 'Search Pages and Files' : 'Search Pages',
  detail,
  detailLabel = 'Record',
  detailOutlined = false,
  cover,
  coverLabel,
  onCoverClose,
  children,
}: AppShellProps) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const [panelOpen, setPanelOpen] = useState(defaultPanelOpen);
  const [panelWidth, setPanelWidth] = useState(() => clampWidth(defaultPanelWidth));
  const [asideWidth, setAsideWidth] = useState(() => clampAside(defaultAsideWidth));
  // The section whose panel floats over the page while the panel is undocked.
  const [flyout, setFlyout] = useState<string | null>(null);
  // Whether the floating panel was opened from the rail item (click or Enter) rather than hover, so it
  // stays until dismissed: the way to it, and to Dock Navigation, without hover (keyboard and touch).
  const [flyoutPinned, setFlyoutPinned] = useState(false);
  // Docking from the floating panel: the floating panel stays as an overlay that grows from where it floated into the
  // docked slot while the slot opens and pushes the page over, and fades only once the page behind it has loaded.
  const [morph, setMorph] = useState<Morph | null>(null);
  const {
    measure: measureContent,
    provide: provideContent,
    element: contentElement,
    width: contentWidth,
  } = useContentWidth<HTMLElement>();
  // Search is the header's field where the page is at least `md` wide, else the rail's button: in one place, never
  // both. Measured on the page, not the window, so docking the panel or the aside can move it.
  const searchInHeader = !hideHeader && !cover && (contentWidth ?? 0) >= theme.breakpoints.values.md;
  // The header's start, measured as `main` is, so the scope can fit itself to the room it's given (ScopePicker).
  const { measure: measureHeaderStart, provide: provideHeaderStart } = useContentWidth<HTMLElement>();
  const asideFloats = Boolean(aside && asideOpen && wide && !asideDocked);
  const {
    ref: floatRef,
    position: floatPosition,
    size: floatSize,
    measured: floatMeasured,
    dragging,
    resizing,
    handlers: dragHandlers,
    resizeHandle,
  } = useFloatingDrag(defaultAsidePosition, onAsidePositionChange, asideFloats, defaultAsideFloatSize, onAsideFloatSizeChange);
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panelRef = useRef<HTMLDivElement>(null);
  // The rail item a section's popover stands beside, set as it is hovered or clicked.
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  const [companyAnchor, setCompanyAnchor] = useState<HTMLElement | null>(null);
  const [searchOpen, showSearch, hideSearch] = useBackToClose();

  useEffect(
    () => () => {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
    },
    [],
  );

  const current = sections.find((item) => item.id === section);
  // A panel is docked only where there is one to dock: on a section with no panel (Home), nothing is docked, so the
  // rail previews on hover there even with the panel set open.
  const docked = panelOpen && hasPanel(current);
  const flyoutSection = sections.find((item) => item.id === flyout);
  const flyoutWidth = panelWidth - flyoutInset;

  const closeFlyout = () => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    setFlyout(null);
    setFlyoutPinned(false);
  };
  const togglePanel = (open: boolean) => {
    // Docking from the floating panel, it grows from where it floated into the docked slot; docking another section's
    // panel goes to that section, so the panel that docks is the one that was showing.
    const from = flyout;
    const root = rootRef.current;
    const frame = frameRef.current;
    const floatingPanelEl = flyoutRef.current;
    if (open && from && root && frame && floatingPanelEl && !reduceMotion) {
      const slot = rectIn(frame, root);
      // The slot sits inside the frame's 1px border.
      setMorph({
        id: from,
        from: rectIn(floatingPanelEl, root),
        to: { top: slot.top + 1, left: slot.left + 1, width: panelWidth, height: slot.height - 2 },
        phase: 'from',
      });
    } else {
      setMorph(null);
    }
    closeFlyout();
    setPanelOpen(open);
    onPanelOpenChange?.(open);
    if (open && from && from !== section) onSectionChange?.(from);
  };
  const morphDuration = theme.transitions.duration.standard;
  const fadeDuration = theme.transitions.duration.shorter;
  // The overlay paints once at the floating panel's place, then grows. Timers mirror the transitions, so a lost
  // `transitionend` (a hidden tab) can't strand it.
  useLayoutEffect(() => {
    if (morph?.phase !== 'from') return;
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => setMorph((m) => (m?.phase === 'from' ? { ...m, phase: 'to' } : m))),
    );
    return () => cancelAnimationFrame(frame);
  }, [morph?.phase]);
  useEffect(() => {
    if (morph?.phase !== 'to') return;
    const timer = setTimeout(() => setMorph((m) => (m?.phase === 'to' ? { ...m, phase: 'grown' } : m)), morphDuration);
    return () => clearTimeout(timer);
  }, [morph?.phase, morphDuration]);
  // Grown and the page loaded, the overlay fades out over the docked panel, then goes.
  const fading = morph?.phase === 'grown' && !loading;
  useEffect(() => {
    if (!fading) return;
    const timer = setTimeout(() => setMorph((m) => (m?.phase === 'grown' ? null : m)), fadeDuration);
    return () => clearTimeout(timer);
  }, [fading, fadeDuration]);

  const resize = (width: number) => {
    const next = clampWidth(width);
    setPanelWidth(next);
    onPanelWidthChange?.(next);
  };
  const resizeAside = (width: number) => {
    const next = clampAside(width);
    setAsideWidth(next);
    onAsideWidthChange?.(next);
  };
  // While no panel is docked, rail items open their section's panel on hover instead of a tooltip; a Missing section has
  // no panel.
  const flies = !docked;
  // A popover isn't a panel, so its rail item opens it whether or not a panel is docked.
  const previews = (item: AppShellSection) => hasPopover(item) || (flies && hasPanel(item) && !item.missing);
  const popoverOpen = hasPopover(flyoutSection);
  // Whether the rail's items open what they preview on hover: while no panel is docked, or while a popover is open.
  const hovers = flies || popoverOpen;
  const openFlyout = (item: AppShellSection) => {
    if (flyoutPinned) return;
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    if (!previews(item)) {
      setFlyout(null);
      return;
    }
    // A short rest before the first panel opens; once one is open, the next follows the pointer at once.
    openTimer.current = setTimeout(() => setFlyout(item.id), flyout ? 0 : flyoutOpenDelay);
  };
  const keepFlyout = () => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
  };
  const leaveFlyout = () => {
    if (flyoutPinned) return;
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setFlyout(null), flyoutCloseDelay);
  };
  // Escape, or a click outside, closes the pinned panel or popover; Escape hands focus back to the rail item.
  const dismissFlyout = (refocus: boolean) => {
    const button = popoverOpen ? popoverAnchor : railRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    closeFlyout();
    if (refocus) button?.focus();
  };
  const chooseSection = (id: string) => {
    // A section that is a popover has no page: a click pins it open, and a second click closes it.
    if (hasPopover(sections.find((item) => item.id === id))) {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
      if (flyoutPinned && flyout === id) closeFlyout();
      else {
        setFlyout(id);
        setFlyoutPinned(true);
      }
      return;
    }
    // Undocked, the current section's rail item opens (or closes) its panel instead of reloading the section.
    if (!panelOpen && id === section && hasPanel(current)) {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
      if (flyoutPinned && flyout === id) closeFlyout();
      else {
        setFlyout(id);
        setFlyoutPinned(true);
      }
      return;
    }
    closeFlyout();
    onSectionChange?.(id);
  };
  const choosePage = (id: string, sectionId: string) => {
    closeFlyout();
    onPageChange?.(id, sectionId);
  };

  // A pinned panel or popover takes focus, so keyboard users land in it.
  useEffect(() => {
    if (!flyoutPinned) return;
    const focus = () => flyoutRef.current?.querySelector<HTMLElement>('button, a[href]')?.focus();
    if (flyoutRef.current) return focus();
    // A popover mounts through a portal, a frame after it is pinned.
    const frame = requestAnimationFrame(focus);
    return () => cancelAnimationFrame(frame);
  }, [flyoutPinned, flyout]);
  // Escape closes a section's popover wherever focus is, since hover opens it without moving focus.
  useEffect(() => {
    if (!popoverOpen) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) dismissFlyout(flyoutPinned);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popoverOpen, flyoutPinned, flyout]); // eslint-disable-line react-hooks/exhaustive-deps

  const railButton = { width: 48, height: 48, flex: 'none', justifyContent: 'center', borderRadius: 1, p: 0 } as const;

  const railItem = (item: AppShellSection) => {
    // A Missing section's tooltip is its name; its accessible name adds that it opens the upgrade page.
    const name = item.missing
      ? `${item.label}. Opens the upgrade page`
      : item.badge
        ? `${item.label}, ${item.badge}`
        : item.label;
    const glyph = <SectionGlyph section={item} />;
    return (
      <ListItem key={item.id} disablePadding>
        <Tooltip title={previews(item) ? '' : item.missing ? item.label : name} placement="right">
          <ListItemButton
            aria-label={name}
            aria-current={item.id === section ? 'page' : undefined}
            {...(hasPopover(item) ? { 'aria-haspopup': 'dialog' as const, 'aria-expanded': item.id === flyout } : {})}
            selected={item.id === section}
            onClick={(event) => {
              if (hasPopover(item)) setPopoverAnchor(event.currentTarget);
              rowClick(item.href, () => chooseSection(item.id))(event);
            }}
            onPointerEnter={
              hovers || hasPopover(item)
                ? (event) => {
                    if (hasPopover(item) && !flyoutPinned) setPopoverAnchor(event.currentTarget);
                    openFlyout(item);
                  }
                : undefined
            }
            {...(item.href ? { component: 'a', href: item.href } : {})}
            sx={{
              ...railButton,
              // The item whose panel is floating keeps its hover color while the pointer is over the panel.
              ...(item.id === flyout && item.id !== section && { bgcolor: 'action.hover' }),
            }}
          >
            <ListItemIcon sx={{ minWidth: 0, color: item.id === section ? 'text.primary' : 'text.secondary' }}>
              {item.missing ? (
                glyph
              ) : item.count ? (
                // The count: a circle in `count.main` (the `count-color` departure), a quarter of its size off the
                // icon's corner, so a two-digit count stays inside the 48px button.
                <Badge
                  badgeContent={item.count}
                  max={99}
                  sx={(theme) => ({
                    '& .MuiBadge-badge': {
                      transform: `scale(1) translate(calc(25% + ${theme.spacing(0.25)}), calc(-25% - ${theme.spacing(0.25)}))`,
                      width: theme.spacing(2.25),
                      height: theme.spacing(2.25),
                      minWidth: 0,
                      p: 0,
                      borderRadius: '50%',
                      fontSize: theme.typography.pxToRem(10),
                      bgcolor: 'count.main',
                      color: 'count.contrastText',
                    },
                  })}
                >
                  {glyph}
                </Badge>
              ) : (
                <Badge variant="dot" color="secondary" invisible={!item.badge}>
                  {glyph}
                </Badge>
              )}
            </ListItemIcon>
          </ListItemButton>
        </Tooltip>
      </ListItem>
    );
  };

  // Floats inside the frame, 8px in from its edges (its 1px border included), so the corners are
  // concentric: the frame's 16px is the panel's theme radius (8px) plus the gap. Elevation 2 puts it on
  // level3, a step below the menu surface, with the lowest shadow that still lifts it off the page.
  // Its offsets are measured from the shell, so they add the frame's own gap to the window.
  const floatingPanel = hasPanel(flyoutSection) && !popoverOpen && (
    <Paper
      elevation={2}
      onPointerEnter={keepFlyout}
      onPointerLeave={leaveFlyout}
      ref={flyoutRef}
      onKeyDown={(event) => event.key === 'Escape' && dismissFlyout(flyoutPinned)}
      sx={{
        position: 'absolute',
        top: (t) => t.spacing(frameGap + 1),
        bottom: (t) => t.spacing(frameGap + 1),
        left: (t) => `calc(${railWidth}px + ${t.spacing(1)})`,
        zIndex: 'drawer',
        display: 'flex',
        borderRadius: 1,
        overflow: 'hidden',
      }}
    >
      <SectionPanel
        key={flyoutSection.id}
        section={flyoutSection}
        page={flyoutSection.id === section ? page : undefined}
        width={flyoutWidth}
        toggle={{ label: 'Dock Navigation', icon: 'left_panel_open', onClick: () => togglePanel(true) }}
        onChoose={(id) => choosePage(id, flyoutSection.id)}
      />
    </Paper>
  );

  // A section's popover: beside its rail item, top edges level, 12px off it. Opened by hover it closes when the pointer
  // leaves; pinned by a click, on Escape or a click outside. One size whatever it holds, so it doesn't shrink from its
  // loading state to an empty list.
  const popoverPaper = hasPopover(flyoutSection) && (
    <Paper
      elevation={8}
      role="dialog"
      aria-label={flyoutSection.label}
      ref={flyoutRef}
      onPointerEnter={keepFlyout}
      onPointerLeave={leaveFlyout}
      // Working in it keeps it open, as a click on its rail item does.
      onPointerDown={() => {
        if (!flyoutPinned) setFlyoutPinned(true);
      }}
      sx={{
        width: (t) => t.spacing(84),
        maxWidth: (t) => `calc(100vw - ${railWidth}px - ${t.spacing(3)})`,
        height: (t) => `min(${t.spacing(70)}, calc(100vh - ${t.spacing(4)}))`,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 1,
        overflow: 'hidden',
      }}
    >
      <PopoverContent section={flyoutSection} close={closeFlyout} />
    </Paper>
  );
  const sectionPopover = popoverPaper && popoverAnchor && (
    <Popper
      open
      anchorEl={popoverAnchor}
      placement="right-start"
      modifiers={[{ name: 'offset', options: { offset: [0, 12] } }]}
      sx={{ zIndex: 'drawer' }}
    >
      {/* Always mounted, so pinning doesn't remount the content; it acts only while pinned, and leaves a click on the
          rail item to the item, which closes it. */}
      <ClickAwayListener
        onClickAway={(event) => {
          if (flyoutPinned && !(event.target instanceof Node && popoverAnchor?.contains(event.target))) dismissFlyout(false);
        }}
      >
        {popoverPaper}
      </ClickAwayListener>
    </Popper>
  );

  // The docking panel's overlay: the floating panel carried on from where it floated into the docked slot. Purely
  // visual (the docked panel under it is the live one), so it takes no pointer events and is hidden from readers.
  const morphSection = sections.find((item) => item.id === morph?.id);
  const morphPanel = morph && hasPanel(morphSection) && (
    <Paper
      // Elevation 2 is the floating panel's (level3, shadowed), 0 flat: changing it on one element lets the shadow
      // transition with the rest, and the background goes to the docked panel's level1.
      elevation={morph.phase === 'from' ? 2 : 0}
      aria-hidden
      sx={(t) => {
        const at = morph.phase === 'from' ? morph.from : morph.to;
        const corner = 'calc(2 * var(--mui-shape-borderRadius) - 1px)';
        return {
          // Settled, two classes, to outrank the flat Paper's level2 (as the theme's Card does).
          ...(morph.phase !== 'from' && { '&.MuiPaper-root': { bgcolor: 'background.level1' } }),
          position: 'absolute',
          zIndex: 'drawer',
          display: 'flex',
          overflow: 'hidden',
          pointerEvents: 'none',
          top: at.top,
          left: at.left,
          width: at.width,
          height: at.height,
          // The frame's inner corners on the left, square on the right where the page continues.
          borderRadius: morph.phase === 'from' ? 1 : `${corner} 0 0 ${corner}`,
          opacity: fading ? 0 : 1,
          transition:
            t.transitions.create(
              ['top', 'left', 'width', 'height', 'background-color', 'box-shadow', 'border-radius'],
              {
                duration: morphDuration,
                easing: t.transitions.easing.easeInOut,
              },
            ) + `, opacity ${fadeDuration}ms ${t.transitions.easing.easeOut}`,
        };
      }}
    >
      <SectionPanel
        key={morphSection.id}
        section={morphSection}
        page={morphSection.id === section ? page : undefined}
        width="100%"
        toggle={{ label: 'Collapse Navigation', icon: 'left_panel_close', onClick: () => {} }}
        onChoose={() => {}}
      />
    </Paper>
  );

  const rail = (
    <Stack
      ref={railRef}
      component="nav"
      aria-label="Main"
      onPointerLeave={hovers ? leaveFlyout : undefined}
      // The company's avatar lines up with the scope's: the frame's 1px border, then 8px.
      sx={{ width: railWidth, flexShrink: 0, alignItems: 'center', pb: 2, pt: (t) => `calc(${t.spacing(1)} + 1px)`, gap: 2 }}
    >
      <Tooltip title={company.name} placement="right">
        <IconButton
          aria-label={`Switch Company: ${company.name}`}
          aria-haspopup="menu"
          aria-expanded={Boolean(companyAnchor)}
          onClick={(event) => setCompanyAnchor(event.currentTarget)}
          onPointerEnter={hovers && !flyoutPinned ? closeFlyout : undefined}
          sx={{
            width: 40,
            height: 40,
            p: 0,
            ...(!company.logo && {
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              typography: 'subtitle2',
              '&:hover': { bgcolor: 'primary.dark' },
            }),
          }}
        >
          {company.logo ? <CompanyMark company={company} size={40} /> : initialsOf(company.name)}
        </IconButton>
      </Tooltip>
      <List
        disablePadding
        sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}
      >
        {sections.filter((item) => item.placement !== 'end').map(railItem)}
      </List>
      <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {/* The app-wide Search, in the rail's foot above Notifications, wherever the rail is: beside the header's Search
            field, or in place of it on a page narrower than `md`, one with no header, or one under `cover`. */}
        <ListItem disablePadding>
          <Tooltip title="Search" placement="right">
            <ListItemButton
              aria-label="Search"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              onClick={() => {
                closeFlyout();
                showSearch();
              }}
              onPointerEnter={hovers && !flyoutPinned ? closeFlyout : undefined}
              sx={railButton}
            >
              <ListItemIcon sx={{ minWidth: 0, color: 'text.secondary' }}>
                <Icon name="search" />
              </ListItemIcon>
            </ListItemButton>
          </Tooltip>
        </ListItem>
        {sections.filter((item) => item.placement === 'end').map(railItem)}
      </List>
    </Stack>
  );

  if (!wide) {
    return (
      <PhoneShell
        {...{
          company,
          sections,
          section,
          page,
          headerStart,
          headerEnd,
          headerBelow,
          aside,
          asideOpen,
          asideLabel,
          onAsideClose,
          onSectionChange,
          onPageChange,
          companies,
          onCompanyChange,
          onAddCompany,
          onSearch,
          searchLabel,
          detail,
          detailLabel,
        }}
      >
        {children}
      </PhoneShell>
    );
  }

  const asideBesidePage = Boolean(aside && asideOpen && asideDocked);

  return (
    // On wide screens the frame fills the window and only `main` scrolls.
    <Box
      ref={rootRef}
      sx={{
        position: 'relative',
        display: 'flex',
        height: '100dvh',
        overflow: 'hidden',
        bgcolor: 'background.level0',
        // 4px from the window's top, right and bottom; the rail takes the left.
        p: frameGap,
        pl: 0,
      }}
    >
      {skipLink}
      {rail}
      <Box
        ref={frameRef}
        sx={{
          display: 'flex',
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
          bgcolor: 'background.level2',
          // The frame rounds at the card radius, so the panel's rows, 8px in, keep concentric corners.
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
        }}
      >
        {docked && hasPanel(current) && (
          <>
            {/* Docking from the floating panel, the slot opens from nothing to the panel's width, pushing the page over
                while the overlay grows into it; the panel inside keeps its full width, so nothing reflows. */}
            <Box
              ref={panelRef}
              sx={{
                bgcolor: 'background.level1',
                display: 'flex',
                minHeight: 0,
                overflow: 'hidden',
                flexShrink: 0,
                width: morph?.phase === 'from' ? 0 : panelWidth,
                transition: morph
                  ? theme.transitions.create('width', {
                      duration: morphDuration,
                      easing: theme.transitions.easing.easeInOut,
                    })
                  : 'none',
              }}
            >
              <SectionPanel
                key={current.id}
                section={current}
                page={page}
                width={panelWidth}
                toggle={{ label: 'Collapse Navigation', icon: 'left_panel_close', onClick: () => togglePanel(false) }}
                onChoose={(id) => choosePage(id, current.id)}
              />
            </Box>
            <ResizeEdge
              label="Resize Navigation"
              value={panelWidth}
              min={minPanelWidth}
              max={maxPanelWidth}
              page="right"
              onResize={resize}
              widthAt={(x) => {
                const left = panelRef.current?.getBoundingClientRect().left;
                return left === undefined ? undefined : x - left;
              }}
            />
          </>
        )}
        {/* The page and the cover share one grid cell, so the cover sits over the page without positioning the column. */}
        <Box
          sx={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateRows: 'minmax(0, 1fr)', gridTemplateColumns: 'minmax(0, 1fr)' }}
        >
          <Stack inert={Boolean(cover)} sx={{ gridArea: '1 / 1', minWidth: 0, minHeight: 0 }}>
            {!hideHeader && (
              <AppBar position="static" color="transparent" elevation={0}>
                {/* 56px with a divider under it, the scope flush with the frame: its 40px badge or photo sits 8px from the
                    frame, so its 8px corners are concentric with the frame's 16px. The page controls are 40px, 8px from
                    the frame's edge and from the header's top and foot. */}
                <Toolbar
                  disableGutters
                  sx={{
                    gap: 2,
                    pr: 1,
                    minHeight: (t) => ({ xs: t.spacing(7) }),
                    alignItems: 'stretch',
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                >
                  {/* Dock Navigation lives in the panel, so the header's room goes to the scope. Its width is measured and
                      handed down, so the scope can fit itself to it. */}
                  <Box ref={measureHeaderStart} sx={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                    {provideHeaderStart(headerStart)}
                  </Box>
                  {searchInHeader && <HeaderSearch open={searchOpen} onOpen={showSearch} />}
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>{headerEnd}</Box>
                </Toolbar>
                {headerBelow}
              </AppBar>
            )}
            {/* Positioned, so what a page positions absolutely (MUI's visually hidden labels) scrolls inside `main`
                instead of stretching the frame below the fold, which a focus change then scrolls out of view. */}
            <Box
              ref={measureContent}
              component="main"
              id="main"
              tabIndex={-1}
              sx={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', p: 2, outline: 'none' }}
            >
              {provideContent(
                <PageScrollProvider value={{ root: contentElement, top: theme.spacing(-2), edge: 0, inset: 2 }}>{children}</PageScrollProvider>,
              )}
            </Box>
          </Stack>
          {cover && (
            <Box
              component="section"
              aria-label={coverLabel}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && onCoverClose) {
                  event.stopPropagation();
                  onCoverClose();
                }
              }}
              sx={{ gridArea: '1 / 1', zIndex: 'appBar', display: 'flex', minWidth: 0, minHeight: 0, bgcolor: 'background.level1' }}
            >
              {cover}
            </Box>
          )}
        </Box>
        {asideBesidePage && (
          <>
            <ResizeEdge
              label={`Resize ${asideLabel}`}
              value={asideWidth}
              min={minAsideWidth}
              max={maxAsideWidth}
              page="left"
              onResize={resizeAside}
              widthAt={(x) => {
                const right = frameRef.current?.getBoundingClientRect().right;
                return right === undefined ? undefined : right - 1 - x;
              }}
            />
            <Box
              component="aside"
              aria-label={asideLabel}
              sx={{ width: asideWidth, flexShrink: 0, minHeight: 0, display: 'flex', flexDirection: 'column', bgcolor: 'background.level1' }}
            >
              {aside}
            </Box>
          </>
        )}
      </Box>
      {morphPanel}
      {sectionPopover}
      {flies &&
        floatingPanel &&
        // Pinned, a click outside closes it. Mounted only then, so the click that pins it doesn't count.
        (flyoutPinned ? (
          <ClickAwayListener onClickAway={() => dismissFlyout(false)}>{floatingPanel}</ClickAwayListener>
        ) : (
          floatingPanel
        ))}
      <SearchDialog
        open={searchOpen}
        sections={sections}
        fullScreen={false}
        onClose={() => hideSearch()}
        onChoose={(id, sectionId) => hideSearch(() => choosePage(id, sectionId))}
        onSearch={onSearch}
        onChooseResult={(choose) => hideSearch(choose)}
        label={searchLabel}
      />
      <CompanyMenu
        anchorEl={companyAnchor}
        open={Boolean(companyAnchor)}
        company={company}
        companies={companies}
        placement="right"
        onClose={() => setCompanyAnchor(null)}
        onChoose={(id) => {
          setCompanyAnchor(null);
          if (id !== company.id) onCompanyChange?.(id);
        }}
        onAdd={
          onAddCompany &&
          (() => {
            setCompanyAnchor(null);
            onAddCompany();
          })
        }
      />
      {asideFloats && (
        // Undocked, the aside floats over the page at the bottom right, at its column's width and a contained height until
        // it has a size of its own, above the page and the floating panel. Its content's drag handle (its header) moves
        // it; its edges and corners resize it, kept 8px inside the window.
        <Box
          ref={floatRef}
          {...dragHandlers}
          sx={{
            position: 'fixed',
            right: floatPosition.right,
            bottom: floatPosition.bottom,
            width: floatSize?.width ?? asideWidth,
            maxWidth: 'calc(100vw - 16px)',
            height: floatSize?.height ?? 'min(640px, calc(100dvh - 32px))',
            maxHeight: 'calc(100dvh - 16px)',
            display: 'flex',
            zIndex: 'modal',
            userSelect: dragging || resizing ? 'none' : undefined,
          }}
        >
          <Paper
            component="aside"
            elevation={0}
            aria-label={asideLabel}
            sx={{
              // Two classes, to outrank the elevation's surface (as the theme's Card does): the docked column's level1.
              '&.MuiPaper-root': { bgcolor: 'background.level1' },
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              // A floating layer: its own edge and a shadow, raised further while it's dragged or resized.
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              boxShadow: dragging || resizing ? 16 : 8,
              overflow: 'hidden',
              '& [data-drag-handle]': { cursor: dragging ? 'grabbing' : 'grab' },
            }}
          >
            {aside}
          </Paper>
          <FloatResizeHandles label={asideLabel} size={floatMeasured} handle={resizeHandle} />
        </Box>
      )}
      {detail && (
        // The record, drawn as the undocked section panel is and mirrored to the right. Elevation 2 puts it on level3 with
        // a low shadow; it floats inside the frame, 8px in from the frame's edges (its offsets add the frame's gap to the
        // window), so its corners are concentric with the frame's; and it sits on the modal layer after the floating
        // aside, so it is above the aside, docked or floating, while dialogs (portaled after it) stay above it. No scrim:
        // the page beneath stays live.
        <Paper
          component="aside"
          elevation={2}
          aria-label={detailLabel}
          sx={{
            position: 'absolute',
            top: (t) => t.spacing(frameGap + 1),
            bottom: (t) => t.spacing(frameGap + 1),
            right: (t) => t.spacing(frameGap + 1),
            width: (t) => `min(${t.spacing(55)}, calc(100% - ${railWidth}px - ${t.spacing(3)}))`,
            zIndex: 'modal',
            display: 'flex',
            borderRadius: 1,
            overflow: 'hidden',
            // Every drawer draws its edge (`drawer-edge`): this one floats clear of the frame, so all four sides face the page.
            border: 1,
            borderColor: detailOutlined ? 'border.level2' : 'divider',
          }}
        >
          {detail}
        </Paper>
      )}
    </Box>
  );
}
