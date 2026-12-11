import { useEffect, useId, useState, type ReactNode } from 'react';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import ToggleButton from '@mui/material/ToggleButton';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { Icon, type IconName } from '../icons';
import { useContentUp, usePageWidth } from './contentWidth';
import { fadeEnd, useCutOff } from './fadeText';
import { fitFilters } from './fitFilters';
import { PeriodPicker, type PeriodPickerProps } from './PeriodPicker';

/** One line of text that fades out where it's cut off. */
function FadeText({ children }: { children: ReactNode }) {
  const { ref, cut } = useCutOff<HTMLSpanElement>(children);
  return (
    <Box component="span" ref={ref} title={cut && typeof children === 'string' ? children : undefined} sx={{ display: 'block', minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', ...(cut && fadeEnd) }}>
      {children}
    </Box>
  );
}

/** One way to show a page's content, offered in the view menu. */
export type FilterBarView<T extends string> = {
  /** Identifies the view. */
  value: T;
  /** Its name, in the menu and in the button's name and tooltip: "Dashboard". */
  label: string;
  /** Its icon, on the button while it's chosen and in the menu. */
  icon: IconName;
};

/**
 * One filter in the bar's priority order. On the row it's a field naming the filter and showing what's
 * chosen, which opens `control` in a popover under it; a yes/no (`toggle`) is a toggle button that sets itself in one
 * click. Folded into the Filters field, it's a section of the popover or sheet: its name over `control`, or a switch.
 */
export type FilterBarItem = {
  /** Identifies the filter. */
  id: string;
  /** Its name: the field's label, the popover's title, the section's heading. */
  label: string;
  /** What's chosen, as the field's value: "All", "Electricity, Water", "40–85%". Not used for a toggle. */
  summary?: string;
  /** Set away from its default, for the Filters field's count and its Clear. */
  set: boolean;
  /** Sets it back to its default. */
  onClear: () => void;
  /** Its width on the row, `itemMaxWidth` at most. Default `itemWidth` (200); a toggle's is its label's. */
  width?: number;
  /** The filter's own control, drawn in its popover and in the Filters field's sheet. */
  control?: ReactNode;
  /** One choice from a plain list instead of a control: a select on the row and inside the Filters field. `detail` sits at the option's right, such as a utility's unit. */
  menu?: { value: string; options: { value: string; label: string; detail?: string }[]; onChange: (next: string) => void };
  /** A yes/no instead of a control: a toggle button on the row, a switch inside the Filters field. */
  toggle?: { checked: boolean; onChange: (next: boolean) => void; disabled?: boolean };
};

export type FilterBarProps<T extends string> = {
  /**
   * The filters in priority order, one each: as many as fit sit on the row, most important first, and the
   * rest fold into the Filters field in the same order. Default none.
   */
  items?: FilterBarItem[];
  /** The bar's accessible name. Default `'Filters'`. */
  label?: string;
  /** The period, on the right, for a bar inside a page rather than in its header, whose own `period` sits on the title's row: `PeriodPicker`'s props, which the bar sizes itself. Default none. */
  period?: Omit<PeriodPickerProps, 'fullWidth' | 'size'>;
  /** The chosen view and every view it offers, at the row's right. Default none. */
  view?: { value: T; options: FilterBarView<T>[]; onChange: (next: T) => void };
  /**
   * The page's search at the row's start, one per page: a search field at `searchWidth` (240px) least and
   * `searchMaxWidth` (400px) most, the filters that fit beside it, and the free width past it between the filters and
   * the period. A page with a search of its own passes `before` instead. Default none.
   */
  search?: { label: string; value: string; onChange: (next: string) => void };
  /** A control at the row's start that takes its free width up to `searchMaxWidth`, a page's own search field; with it the bar leaves no margin under itself, and every filter folds unless `beforeWidth` is given. Default none. */
  before?: ReactNode;
  /** The least width `before` takes: with it, the filters that fit beside it sit on the row, as they would without it. Default none: with `before`, every filter folds. */
  beforeWidth?: number;
  /** The page's own buttons (Import CSV, Invite) at the row's right end, after the period and before the view, which always ends the row. They never fold, their width is taken before the filters fit, they stand 40px tall as the fields do, and where the row can't hold them they wrap with the view to a row of their own. Default none. */
  actions?: ReactNode;
  /** The page's other buttons, in one More Actions menu after `actions`, so the row keeps one main button. A disabled item gives its reason as a tooltip. Default none. */
  more?: FilterBarMoreItem[];
  /** Filters with no control in the bar, such as a URL parameter set from another page: a chip each after the bar's own, cleared by its × and by Clear All. Default none. */
  chips?: FilterBarChip[];
};

/** One button in the bar's More Actions menu. */
export type FilterBarMoreItem = {
  /** Its name: "Export CSV". */
  label: string;
  /** Its icon, at the item's left. Default none. */
  icon?: IconName;
  /** What it does. */
  onClick: () => void;
  /** It can't be used now. Default `false`. */
  disabled?: boolean;
  /** Why it's disabled, as its tooltip. Default none. */
  disabledReason?: string;
};

/** A filter with no control in the bar, shown as a chip with the bar's own. */
export type FilterBarChip = {
  /** Identifies it. */
  id: string;
  /** Its name and value, as the chip's text: "Attached To: Boiler 2". */
  label: string;
  /** Removes it. */
  onClear: () => void;
};

/** The least width a search at the row's start takes, so the filters that fit stay beside it. */
export const searchWidth = 240;
/** The most width a search at the row's start takes, so a page with few filters doesn't stretch it across the row. */
export const searchMaxWidth = 400;

/** A filter's width on the row in the priority order, unless it says otherwise. */
export const itemWidth = 200;
/** The most any filter's control takes on the row; longer text fades out (`./fadeText`). */
export const itemMaxWidth = 200;
const widthOf = (item: FilterBarItem) => Math.min(itemMaxWidth, item.width ?? itemWidth);
/** A toggle's width on the row: its label at about 8px a character, the check and the button's padding. */
const toggleWidth = (label: string) => Math.min(itemMaxWidth, 56 + label.length * 8);

// The widths the full bar needs on one row: each filter at its width, the Filters field, the period field (it holds its width whatever
// it names), the view's icon button and the bar's 16px gaps.
const periodWidth = 260;
const viewWidth = 40;
const filtersFieldWidth = 140;
/** The room kept for Clear All to the right of the filters, set or not, so the row doesn't refold when a filter is set. */
const clearAllWidth = 96;
/** The most the Filters field takes where it has the row to itself, as any filter's. */
const filtersFieldMax = itemMaxWidth;
const barGap = 16;
/** Below this page width the period takes a row of its own: the period at its narrowest, the Filters field and the view. */
const compactRow = 200 + barGap + filtersFieldWidth + barGap + viewWidth;

/** The width an element takes, kept current as it changes, for the actions the filters fit beside. */
function useWidth() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!node) return;
    // A ResizeObserver reports the element's size once as it starts observing, then on every change.
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return { measure: setNode, width: node ? width : 0 };
}

/** The Filters field: a read-only field, as the period's is, so the row is one height. Its value says how many are set, and `aria-expanded` whether its sheet is open. */
function FiltersField({ set, expanded, onOpen, grow }: { set: number; expanded: boolean; onOpen: (anchor: HTMLElement) => void; grow: boolean }) {
  return (
    <TextField
      label="Filters"
      value={set === 0 ? 'None' : `${new Intl.NumberFormat().format(set)} set`}
      onClick={(event) => onOpen(event.currentTarget)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
          event.preventDefault();
          onOpen(event.currentTarget);
        }
      }}
      slotProps={{
        input: {
          readOnly: true,
          endAdornment: (
            <InputAdornment position="end">
              <Icon name="tune" />
            </InputAdornment>
          ),
          sx: { cursor: 'pointer' },
        },
        // A combobox, as the period's field is, so it may say whether its sheet is open.
        htmlInput: { role: 'combobox', 'aria-haspopup': 'dialog', 'aria-expanded': expanded, sx: { cursor: 'pointer' } },
      }}
      sx={{ width: filtersFieldWidth, maxWidth: filtersFieldMax, flexShrink: 0, flexGrow: grow ? 1 : 0 }}
    />
  );
}

/** The view: an outlined icon button showing the chosen view's icon, which opens a menu of every view; a menu rather than a toggle, so there can be more than two. */
function ViewMenu<T extends string>({ value, options, onChange }: NonNullable<FilterBarProps<T>['view']>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const current = options.find((option) => option.value === value) ?? options[0];
  return (
    <>
      <Tooltip title={`View: ${current.label}`}>
        <IconButton
          aria-label={`View: ${current.label}`}
          aria-haspopup="menu"
          aria-controls={anchor ? menuId : undefined}
          aria-expanded={Boolean(anchor)}
          onClick={(event) => setAnchor(event.currentTarget)}
          // Outlined like the bar's fields: the control outline at rest, the stronger one on hover, the 40px of a small field.
          sx={{ flexShrink: 0, boxSizing: 'border-box', width: viewWidth, height: viewWidth, border: 1, borderColor: 'control.border', '&:hover': { borderColor: 'control.hover' } }}
        >
          <Icon name={current.icon} />
        </IconButton>
      </Tooltip>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {options.map((option) => (
          <MenuItem
            key={option.value}
            selected={option.value === value}
            onClick={() => {
              onChange(option.value);
              setAnchor(null);
            }}
          >
            <ListItemIcon>
              <Icon name={option.icon} />
            </ListItemIcon>
            <ListItemText primary={option.label} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

/** A filter on the row: a read-only field naming it and showing what's chosen, opening its control in a popover. */
function ItemField({ item }: { item: FilterBarItem }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const titleId = useId();
  const { ref, cut } = useCutOff<HTMLInputElement>(item.summary);
  const open = (field: HTMLElement) => setAnchor(field);
  return (
    <>
      <TextField
        label={item.label}
        value={item.summary ?? ''}
        inputRef={ref}
        onClick={(event) => open(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
            event.preventDefault();
            open(event.currentTarget);
          }
        }}
        slotProps={{
          input: { readOnly: true, endAdornment: <InputAdornment position="end"><Icon name="arrow_drop_down" /></InputAdornment>, sx: { cursor: 'pointer' } },
          inputLabel: { shrink: true },
          htmlInput: { role: 'combobox', 'aria-haspopup': 'dialog', 'aria-expanded': Boolean(anchor), title: cut ? item.summary : undefined, sx: { cursor: 'pointer', ...(cut && fadeEnd) } },
        }}
        sx={{ width: widthOf(item), flexShrink: 0 }}
      />
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { role: 'dialog', 'aria-labelledby': titleId, sx: { mt: 1, width: (t) => `min(${t.spacing(52)}, calc(100vw - ${t.spacing(4)}))` } } }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 1, pl: 2 }}>
          <Typography id={titleId} variant="h6" component="h2" sx={{ flex: 1 }}>
            {item.label}
          </Typography>
          <IconButton aria-label="Close" onClick={() => setAnchor(null)}>
            <Icon name="close" />
          </IconButton>
        </Stack>
        <Stack sx={{ px: 2, pt: 1, pb: 2, gap: 2 }}>
          {item.control}
          <Stack direction="row" sx={{ gap: 1, justifyContent: 'flex-end' }}>
            <Button onClick={item.onClear} disabled={!item.set}>
              Clear
            </Button>
            <Button variant="contained" onClick={() => setAnchor(null)}>
              Done
            </Button>
          </Stack>
        </Stack>
      </Popover>
    </>
  );
}

/** A plain list to choose one from: MUI's select, each option with its detail at its right. */
function ItemMenu({ item, inSheet = false }: { item: FilterBarItem; /** In the Filters field, under its own heading. */ inSheet?: boolean }) {
  const menu = item.menu!;
  return (
    <TextField
      select
      label={inSheet ? undefined : item.label}
      value={menu.value}
      onChange={(event) => menu.onChange(event.target.value)}
      fullWidth={inSheet}
      slotProps={{ select: { renderValue: (value) => <FadeText>{menu.options.find((o) => o.value === value)?.label ?? ''}</FadeText> }, ...(inSheet && { htmlInput: { 'aria-label': item.label } }) }}
      sx={inSheet ? undefined : { width: widthOf(item), flexShrink: 0 }}
    >
      {menu.options.map((option) => (
        <MenuItem key={option.value} value={option.value} sx={{ gap: 3, justifyContent: 'space-between' }}>
          {option.label}
          {option.detail && (
            <Typography component="span" variant="body2" color="textSecondary">
              {option.detail}
            </Typography>
          )}
        </MenuItem>
      ))}
    </TextField>
  );
}

/** A yes/no on the row: a toggle button with its name, ticked and selected while it's on. */
function ItemToggle({ item }: { item: FilterBarItem }) {
  const toggle = item.toggle!;
  return (
    <ToggleButton
      value={item.id}
      selected={toggle.checked}
      disabled={toggle.disabled}
      onChange={() => toggle.onChange(!toggle.checked)}
      color="secondary"
      // The bar's 40px, as its fields are.
      sx={{ height: (t) => t.spacing(5), flexShrink: 0, gap: 0.5, px: 1.5, maxWidth: itemMaxWidth }}
    >
      {toggle.checked && <Icon name="check" fontSize="small" />}
      <FadeText>{item.label}</FadeText>
    </ToggleButton>
  );
}

/** A filter folded into the Filters field: a switch for a yes/no, otherwise its name over its control. */
function ItemSection({ item }: { item: FilterBarItem }) {
  if (item.toggle) {
    const toggle = item.toggle;
    return <FormControlLabel disabled={toggle.disabled} control={<Switch checked={toggle.checked} onChange={(_, on) => toggle.onChange(on)} />} label={item.label} sx={{ ml: 0 }} />;
  }
  return (
    <Stack component="section" aria-label={item.label} sx={{ gap: 1 }}>
      <Typography variant="subtitle2" component="h3">
        {item.label}
      </Typography>
      {item.menu ? <ItemMenu item={item} inSheet /> : item.control}
    </Stack>
  );
}

/** The bar's own search: an outlined field with a search icon, named by `label`. */
function SearchField({ label, value, onChange }: NonNullable<FilterBarProps<string>['search']>) {
  return (
    <TextField
      fullWidth
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{
        htmlInput: { 'aria-label': label },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Icon name="search" />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

/** The page's other buttons in one menu: an outlined icon button, as the view's, opening a menu; a disabled item says why in its tooltip. */
function MoreMenu({ items }: { items: FilterBarMoreItem[] }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  return (
    <>
      <Tooltip title="More Actions">
        <IconButton
          aria-label="More Actions"
          aria-haspopup="menu"
          aria-controls={anchor ? menuId : undefined}
          aria-expanded={Boolean(anchor)}
          onClick={(event) => setAnchor(event.currentTarget)}
          sx={{ flexShrink: 0, boxSizing: 'border-box', width: viewWidth, height: viewWidth, border: 1, borderColor: 'control.border', '&:hover': { borderColor: 'control.hover' } }}
        >
          <Icon name="more_horiz" />
        </IconButton>
      </Tooltip>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        // A disabled item takes focus, so its reason reaches the keyboard as well as the pointer.
        slotProps={{ list: { disabledItemsFocusable: true } }}
      >
        {items.map((item) => (
          <Tooltip key={item.label} title={item.disabled ? (item.disabledReason ?? '') : ''} placement="left" describeChild>
            <MenuItem
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) return;
                setAnchor(null);
                item.onClick();
              }}
              // A disabled item still takes the pointer, for its tooltip.
              sx={{ '&.Mui-disabled': { pointerEvents: 'auto' } }}
            >
              {item.icon && (
                <ListItemIcon>
                  <Icon name={item.icon} />
                </ListItemIcon>
              )}
              <ListItemText primary={item.label} />
            </MenuItem>
          </Tooltip>
        ))}
      </Menu>
    </>
  );
}

/** A set filter's chip text: its name and what's chosen; a yes/no is its name, or "Name: Off" where its default is on. */
function itemChipText(item: FilterBarItem): string {
  if (item.toggle) return item.toggle.checked ? item.label : `${item.label}: Off`;
  const value = item.menu ? (item.menu.options.find((o) => o.value === item.menu!.value)?.label ?? item.menu.value) : item.summary;
  return value ? `${item.label}: ${value}` : item.label;
}

/**
 * Every set filter as a chip under the row, on the row or folded, in the bar's priority order, then `chips`; each
 * chip's × clears its filter. Clear All stands in the bar, to the right of the filters. Nothing while no filter is set.
 */
function SetChips({ items, chips }: { items: FilterBarItem[]; chips: FilterBarChip[] }) {
  const set = items.filter((item) => item.set);
  if (set.length === 0 && chips.length === 0) return null;
  return (
    <Stack direction="row" role="group" aria-label="Active filters" sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      {set.map((item) => (
        <Chip key={item.id} label={itemChipText(item)} onDelete={item.onClear} />
      ))}
      {chips.map((chip) => (
        <Chip key={chip.id} label={chip.label} onDelete={chip.onClear} />
      ))}
    </Stack>
  );
}

/**
 * Clear All, to the right of the filters: clears every filter, on the row and folded, and `chips`. Its room is kept on
 * the row while nothing is set (`clearAllWidth`); the button shows once something is.
 */
function ClearAll({ items, chips }: { items: FilterBarItem[]; chips: FilterBarChip[] }) {
  const set = items.filter((item) => item.set);
  if (set.length === 0 && chips.length === 0) return null;
  return (
    <Button
      startIcon={<Icon name="filter_alt_off" />}
      onClick={() => {
        chips.forEach((chip) => chip.onClear());
        set.forEach((item) => item.onClear());
      }}
      sx={{ flexShrink: 0, whiteSpace: 'nowrap', boxSizing: 'border-box', height: viewWidth }}
    >
      Clear All
    </Button>
  );
}

/**
 * The one filters bar every page uses. A page gives
 * its filters in order of importance, `items`; by the page's width, not the window's, as many as fit sit on the row,
 * most important first, each a field showing what's chosen that opens the filter's own control (or a toggle for a
 * yes/no), and the rest fold into the Filters field in the same order, which counts the set ones inside it and opens
 * them with Clear All and Done. A filter never jumps ahead of a more important one to fill a gap, and nothing moves
 * when a filter is set. Under the row every set filter, on the row or folded, is a chip that clears it. Clear All,
 * which clears every filter, stands after the filters and the Filters field while one is set, its room kept on the
 * row either way, so the row folds the same set or not. `search` puts the page's search at the row's start. The
 * period is pinned on the right, the page's `actions` and `more` after it and the view last; narrowest, the period
 * takes a row of its own.
 * `before` (a search of the page's own) without `beforeWidth` folds every filter. On a phone the search takes a row
 * of its own when a button, the view or Clear All shares the bar.
 *
 * The Filters field opens a popover from `sm` up, one filter to a row, and a bottom sheet on a phone. Every control
 * is small, together, so the bar is 40px tall.
 *
 * @summary The page's filters in priority order on one row, folding from the least important into the Filters field by the page's width.
 * @import import { FilterBar } from 'src/components/FilterBar';
 */
export function FilterBar<T extends string = string>({ search, before, beforeWidth, ...props }: FilterBarProps<T>) {
  if (search) return <ItemsBar {...props} before={<SearchField {...search} />} beforeWidth={searchWidth} spaced />;
  return <ItemsBar {...props} before={before} beforeWidth={beforeWidth} />;
}

/** The bar itself; `spaced` keeps the margin under it with `before`, for the bar's own search. */
function ItemsBar<T extends string>({
  label = 'Filters',
  items = [],
  period,
  view,
  before,
  beforeWidth,
  actions,
  more = [],
  chips = [],
  spaced = false,
}: Omit<FilterBarProps<T>, 'search'> & { spaced?: boolean }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const sheetTitleId = useId();
  const pageWidth = usePageWidth();
  const periodOwnRow = !useContentUp(compactRow);
  const { measure: measureActions, width: actionsWidth } = useWidth();
  const widths = items.map((item) => (item.toggle ? toggleWidth(item.label) : widthOf(item)));
  const pinned =
    (period ? periodWidth + barGap : 0) +
    (view ? viewWidth + barGap : 0) +
    (before && beforeWidth ? beforeWidth + barGap : 0) +
    (actions || more.length > 0 ? actionsWidth + barGap : 0) +
    (items.length > 0 || chips.length > 0 ? clearAllWidth + barGap : 0);
  const onRow = (before && !beforeWidth) || phone ? 0 : fitFilters({ widths, available: pageWidth - pinned, fieldWidth: filtersFieldWidth, gap: barGap });
  const shown = items.slice(0, onRow);
  const inside = items.slice(onRow);
  const insideSet = inside.filter((item) => item.set).length;
  const viewMenu = view && <ViewMenu {...view} />;
  const compact = shown.length === 0;
  const actionsGroup = (actions || more.length > 0) && (
    // Its buttons stand as tall as the bar's fields and view, 40px.
    <Stack
      ref={measureActions}
      direction="row"
      sx={{ gap: 1, flexShrink: 0, alignItems: 'center', ml: 'auto', '& .MuiButton-root': { boxSizing: 'border-box', height: viewWidth } }}
    >
      {actions}
      {more.length > 0 && <MoreMenu items={more} />}
    </Stack>
  );
  const sheetActions = (
    <Stack direction="row" sx={{ gap: 1, justifyContent: 'flex-end' }}>
      {/* Every filter in the bar, on the row and folded. */}
      <Button onClick={() => items.forEach((item) => item.set && item.onClear())} disabled={!items.some((item) => item.set)}>
        Clear All
      </Button>
      <Button variant="contained" onClick={() => setSheetOpen(false)}>
        Done
      </Button>
    </Stack>
  );
  const sections = inside.map((item) => <ItemSection key={item.id} item={item} />);
  const side = compact && (period || before) ? 'right' : 'left';
  const filtersField = (grow: boolean) =>
    inside.length > 0 && (
      <FiltersField
        set={insideSet}
        expanded={sheetOpen}
        onOpen={(field) => {
          setAnchor(field);
          setSheetOpen(true);
        }}
        grow={grow}
      />
    );
  const sheet = inside.length > 0 && (
    <>
      {!phone && (
        <Popover
          open={sheetOpen && Boolean(anchor)}
          anchorEl={anchor}
          onClose={() => setSheetOpen(false)}
          anchorOrigin={{ vertical: 'bottom', horizontal: side }}
          transformOrigin={{ vertical: 'top', horizontal: side }}
          slotProps={{ paper: { role: 'dialog', 'aria-labelledby': sheetTitleId, sx: { mt: 1, width: (t) => `min(${t.spacing(60)}, calc(100vw - ${t.spacing(4)}))`, maxHeight: '80vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' } } }}
        >
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 1, pl: 2 }}>
            <Typography id={sheetTitleId} variant="h6" component="h2" sx={{ flex: 1 }}>
              Filters
            </Typography>
            <IconButton aria-label="Close" onClick={() => setSheetOpen(false)}>
              <Icon name="close" />
            </IconButton>
          </Stack>
          {/* One filter to a row, in priority order: the rich controls want the width. */}
          <Stack sx={{ px: 2, pt: 1, pb: 2, gap: 3, flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>{sections}</Stack>
          <Box sx={{ px: 2, py: 2, borderTop: 1, borderColor: 'divider' }}>{sheetActions}</Box>
        </Popover>
      )}
      {phone && (
        <Drawer
          anchor="bottom"
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          slotProps={{
            paper: {
              'aria-labelledby': sheetTitleId,
              sx: {
                maxHeight: '80dvh',
                borderRadius: 'calc(2 * var(--mui-shape-borderRadius)) calc(2 * var(--mui-shape-borderRadius)) 0 0',
                pb: 'env(safe-area-inset-bottom)',
                overscrollBehavior: 'contain',
              },
            },
          }}
        >
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 1, pl: 3 }}>
            <Typography id={sheetTitleId} variant="h5" component="h2" sx={{ flex: 1 }}>
              Filters
            </Typography>
            <IconButton aria-label="Close" onClick={() => setSheetOpen(false)}>
              <Icon name="close" />
            </IconButton>
          </Stack>
          <Stack sx={{ px: 3, pt: 1, pb: 3, gap: 3, minHeight: 0, overflowY: 'auto' }}>
            {sections}
            {sheetActions}
          </Stack>
        </Drawer>
      )}
    </>
  );

  const anySet = items.some((item) => item.set) || chips.length > 0;
  const chipRow = <SetChips items={items} chips={chips} />;
  const clearAll = <ClearAll items={items} chips={chips} />;
  const margin = before && !spaced ? 0 : 3;
  // On a phone a search with a least width takes a row of its own when a button, the view or Clear All (once a filter
  // is set) shares the bar, so it never shrinks to a sliver.
  const searchOwnRow = Boolean(phone && beforeWidth && (actionsGroup || viewMenu || anySet));

  if (compact) {
    return (
      <>
        <Stack sx={{ gap: 1.5, mb: margin }}>
          <Stack
            direction="row"
            role="group"
            aria-label={label}
            sx={{ gap: 2, rowGap: 1.5, flexWrap: periodOwnRow || searchOwnRow || actionsGroup ? 'wrap' : 'nowrap', alignItems: 'center', justifyContent: period ? 'flex-end' : 'flex-start' }}
          >
            {before && <Box sx={{ flex: searchOwnRow ? '1 0 100%' : 1, minWidth: 0, maxWidth: searchOwnRow ? undefined : searchMaxWidth }}>{before}</Box>}
            {period && (
              <Box sx={{ flex: periodOwnRow ? '1 0 100%' : 1, minWidth: 0 }}>
                <PeriodPicker {...period} fullWidth />
              </Box>
            )}
            {filtersField(!before && (periodOwnRow || !period))}
            {clearAll}
            {(viewMenu || actionsGroup) && (
              <Box sx={{ ml: 'auto', display: 'flex', gap: 2, alignItems: 'center' }}>
                {actionsGroup}
                {viewMenu}
              </Box>
            )}
          </Stack>
          {chipRow}
        </Stack>
        {sheet}
      </>
    );
  }
  return (
    <>
      <Stack sx={{ gap: 1.5, mb: margin }}>
        <Stack direction="row" role="group" aria-label={label} sx={{ gap: 2, alignItems: 'center' }}>
          {before && <Box sx={{ flex: 1, minWidth: beforeWidth, maxWidth: searchMaxWidth }}>{before}</Box>}
          {/* With a search, the free width past it sits between the filters and the period. */}
          <Stack direction="row" sx={{ gap: 2, alignItems: 'center', flex: before ? 'none' : 1, mr: before ? 'auto' : 0, minWidth: 0 }}>
            {shown.map((item) => (item.toggle ? <ItemToggle key={item.id} item={item} /> : item.menu ? <ItemMenu key={item.id} item={item} /> : <ItemField key={item.id} item={item} />))}
            {filtersField(false)}
            {clearAll}
          </Stack>
          {period && <PeriodPicker {...period} />}
          {actionsGroup}
          {viewMenu}
        </Stack>
        {chipRow}
      </Stack>
      {sheet}
    </>
  );
}
