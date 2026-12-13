import { useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import { Icon, type IconName } from '../icons';
import { DetailDepth, DetailSlotContext, type OpenDetail } from './detailSlot';
import {
  DrawerHeader,
  DrawerTabs,
  type DrawerChip,
  type DrawerImage,
  type DrawerOrientation,
  type DrawerTabsProps,
} from './drawerHeader';
import { DrawerTrailContext } from './drawerTrail';

const noSubscribe = () => () => {};
const none: readonly OpenDetail[] = [];
const getNone = () => none;

/**
 * Draws its children in the shell's drawer while it's mounted. Surfaces stack: the last one opened shows, and the ones
 * under it stay mounted, so what they hold is as it was when Back returns to them.
 */
function PageDetail({ label, children }: { label: string; children: ReactNode }) {
  const slot = useContext(DetailSlotContext);
  const stack = slot?.stack;
  const [id] = useState(() => Symbol('detail'));
  const open = useSyncExternalStore(stack?.subscribe ?? noSubscribe, stack?.get ?? getNone, stack?.get ?? getNone);
  useEffect(() => {
    if (!stack) return;
    stack.add({ id, label });
    return () => stack.remove(id);
    // The name a surface opens with; reopening it would move it to the top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, stack]);
  const index = open.findIndex((item) => item.id === id);
  if (!slot?.target || index < 0) return null;
  const top = index === open.length - 1;
  return createPortal(
    <Box hidden={!top} sx={{ display: top ? 'contents' : 'none' }}>
      <DetailDepth.Provider value={index}>{children}</DetailDepth.Provider>
    </Box>,
    slot.target,
  );
}

type DrawerFrameProps = {
  /** What kind of thing the surface shows, as the first chip above its title: `'Month'`, `'Issues'`, `'Alert'`. */
  kind: string;
  /** What the surface is about, as a short line under its title: a property, a utility, a count. Default none. */
  scope?: string;
  /** The surface's title, as an `h2`, the largest text in the drawer, on up to three lines. */
  title: ReactNode;
  /** The kind's icon, beside the title where the surface has no `image`. Default none. */
  icon?: IconName;
  /** What the surface is about, as a picture beside its title: a property's photo, a person's avatar, a company's logo. Default none. */
  image?: DrawerImage;
  /** Chips after the kind: the thing's qualities, such as its status. Three chips show, the rest fold into "+n". Default none. */
  chips?: DrawerChip[];
  /** Where the thing is, under its title: a map pin, its property and the object it is on, each a link to its page; or the scope it spans with a count. Default none. */
  orientation?: DrawerOrientation;
  /** What needs attention on the thing, such as an `Alert`, above its chips. Default none. */
  notice?: ReactNode;
  /** Closes the drawer: the close button and Escape. */
  onClose: () => void;
  /** Returns to the surface this one was opened from, where the URL holds it (`backSearch`). Default closes this one, when another is open under it. */
  onBack?: () => void;
  /** Steps to the previous row or month, where the surface is one of a run. With neither this nor `onNext`, no step buttons; Back takes their place when there is one. Default none. */
  onPrevious?: () => void;
  /** Steps to the next row or month. Default none. */
  onNext?: () => void;
  /** What Previous and Next step through, such as `'issue'`. Default `'item'`. */
  stepNoun?: string;
  /** The way through to the thing's own page, an outlined button beside Close: `{ label: 'View Meter', onClick }`. Default none. */
  viewPage?: { label?: string; onClick: () => void };
  /** Details and Activity, pinned under the header, for a work item: its state and its history. Default none. */
  tabs?: Pick<DrawerTabsProps, 'value' | 'onChange' | 'activityCount' | 'action'>;
  /** A work item's footer, pinned and always open, such as its task controls. Default none. */
  footer?: ReactNode;
  /** The surface's actions, in a footer, right-aligned. Default none: no footer. */
  actions?: ReactNode;
  /** Whether the URL holds the surface (`item`); any other sits over the URL's whole stack, and Back names the surface it sits on. Default `false`. */
  inUrl?: boolean;
  /** Chips in place of the kind, for a surface whose place they already say: `['Month', 'Electricity']`. Default none. */
  breadcrumbs?: string[];
  /** The surface's content, which scrolls. */
  children: ReactNode;
};

export type DrawerSurfaceProps = DrawerFrameProps & {
  /** Whether the surface is open. */
  open: boolean;
  /** The title as text, where `title` isn't, for the drawer's accessible name. Default `title`, or `kind`. */
  label?: string;
};

/**
 * The header, body and footer every surface in the drawer shares, for one that is already in the drawer.
 */
function DrawerFrame({
  kind,
  scope,
  title,
  icon,
  image,
  chips = [],
  orientation,
  notice,
  onClose,
  onBack,
  onPrevious,
  onNext,
  stepNoun = 'item',
  viewPage,
  tabs,
  footer,
  actions,
  inUrl = false,
  breadcrumbs,
  children,
}: DrawerFrameProps) {
  const titleId = useId();
  const tabsId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const depth = useContext(DetailDepth);
  const { under, current } = useContext(DrawerTrailContext);
  const noun = stepNoun.charAt(0).toUpperCase() + stepNoun.slice(1);
  // Back names what it returns to: the surface under this one in the URL's stack, or, for one the URL doesn't hold,
  // the URL's own surface.
  const before = !inUrl && current ? [...under, current] : under;
  const back = onBack ?? (depth > 0 ? onClose : undefined);
  // Opening the surface moves focus to its title.
  useEffect(() => heading.current?.focus(), []);
  return (
    <Stack
      component="section"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        // A surface opened from inside this one is its React child; its Escape closes it alone.
        event.stopPropagation();
        onClose();
      }}
      sx={{ flex: 1, minWidth: 0, minHeight: 0 }}
    >
      <DrawerHeader
        title={title}
        titleId={titleId}
        headingRef={heading}
        image={image}
        icon={icon}
        chips={[...(breadcrumbs?.length ? breadcrumbs : [kind]).map((label) => ({ label })), ...chips]}
        line={scope}
        orientation={orientation}
        notice={notice}
        onBack={back}
        backLabel={back ? before.at(-1) : undefined}
        onPrevious={onPrevious}
        onNext={onNext}
        stepNoun={noun}
        viewPage={viewPage}
        onClose={onClose}
        divider={!tabs}
      />
      {tabs && <DrawerTabs {...tabs} idBase={tabsId} panelId={`${tabsId}-panel`} />}
      {/* Focusable, so the keyboard can scroll it where it holds no control. */}
      <Box
        tabIndex={0}
        {...(tabs
          ? { role: 'tabpanel', id: `${tabsId}-panel`, 'aria-labelledby': `${tabsId}-${tabs.value}` }
          : { role: 'group', 'aria-labelledby': titleId })}
        sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 3, py: 2 }}
      >
        {children}
      </Box>
      {footer && (
        <>
          <Divider />
          <Box sx={{ px: 3, py: 1.5 }}>{footer}</Box>
        </>
      )}
      {actions && (
        <>
          <Divider />
          <Stack direction="row" sx={{ flexWrap: 'wrap', justifyContent: 'flex-end', gap: 1, px: 3, py: 2 }}>
            {actions}
          </Stack>
        </>
      )}
    </Stack>
  );
}

/**
 * One surface in the app's detail drawer: a month, a list of issues, an alert. Its header is the one every drawer
 * shares: the controls (Back to the surface under it, or Previous and Next; View Page; Close), then the kind as the
 * first chip, the title beside its image or its kind's icon, a short line and where the thing is. A work item adds
 * Details and Activity tabs and a footer that stays open. Back returns to the surface under it as it was; the close
 * button and Escape close it. The body scrolls. Surfaces opened from one another stack.
 * Render it anywhere under a `DetailSlotContext` (`useDetailSlot`); with none, it opens as MUI's `Dialog`.
 *
 * @summary One surface in the detail drawer, with the shared drawer header, steps, tabs and footer.
 * @import import { DrawerSurface } from 'src/components/DrawerSurface';
 */
export function DrawerSurface({ open, label, ...frame }: DrawerSurfaceProps) {
  const slot = useContext(DetailSlotContext);
  const titleId = useId();
  if (!open) return null;
  if (!slot) {
    return (
      <Dialog open onClose={frame.onClose} fullWidth maxWidth="sm" scroll="paper" aria-labelledby={titleId}>
        <DialogTitle id={titleId} sx={{ pr: 7 }}>
          {frame.title}
        </DialogTitle>
        <IconButton
          aria-label="Close"
          onClick={frame.onClose}
          sx={{ position: 'absolute', right: (theme) => theme.spacing(1), top: (theme) => theme.spacing(1) }}
        >
          <Icon name="close" />
        </IconButton>
        <DialogContent dividers>{frame.children}</DialogContent>
        {frame.actions && <DialogActions>{frame.actions}</DialogActions>}
      </Dialog>
    );
  }
  return (
    <PageDetail label={`${frame.kind}: ${label ?? (typeof frame.title === 'string' ? frame.title : frame.kind)}`}>
      <DrawerFrame {...frame} />
    </PageDetail>
  );
}
