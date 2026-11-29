import { useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Icon } from '../icons';
import { DetailDepth, DetailSlotContext, type OpenDetail } from './detailSlot';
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

type DrawerTrailProps = {
  /** The surface's own short name, last in the trail. */
  crumb: string;
  /** Whether the URL doesn't hold the surface, such as a figure's explanation: it sits over the URL's whole stack. Default `false`. */
  local?: boolean;
};

/** The trail a surface was reached by ("March › Issues › Meter 4471"); nothing while nothing is under it. */
function DrawerTrail({ crumb, local = false }: DrawerTrailProps) {
  const { under, current } = useContext(DrawerTrailContext);
  const before = local && current ? [...under, current] : under;
  if (!before.length) return null;
  return (
    <Typography variant="caption" component="p" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
      {[...before, crumb].join(' › ')}
    </Typography>
  );
}

type DrawerFrameProps = {
  /** What kind of thing the surface shows, over its title: `'Month'`, `'Issues'`, `'Alert'`. */
  kind: string;
  /** What the surface is about, after the kind: a property, a utility, a count. Default none. */
  scope?: string;
  /** The surface's title, as an `h2`. */
  title: ReactNode;
  /** Closes the drawer: the close button and Escape. */
  onClose: () => void;
  /** Returns to the surface this one was opened from, where the URL holds it (`backSearch`). Default closes this one, when another is open under it. */
  onBack?: () => void;
  /** Steps to the previous row or month, where the surface is one of a run. With neither this nor `onNext`, no step buttons. Default none. */
  onPrevious?: () => void;
  /** Steps to the next row or month. Default none. */
  onNext?: () => void;
  /** What Previous and Next step through, such as `'issue'`. Default `'item'`. */
  stepNoun?: string;
  /** The surface's actions, in a footer. Default none: no footer. */
  actions?: ReactNode;
  /** The surface's short name in the trail: "March". Default `kind`. */
  crumb?: string;
  /** Whether the URL holds the surface (`item`); any other sits over the URL's whole stack. Default `false`. */
  inUrl?: boolean;
  /** The header's top line as breadcrumbs, in place of the trail and the kind, for a surface whose place in the stack they already say. Default none. */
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
function DrawerFrame({ kind, scope, title, onClose, onBack, onPrevious, onNext, stepNoun = 'item', actions, crumb, inUrl = false, breadcrumbs, children }: DrawerFrameProps) {
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const depth = useContext(DetailDepth);
  const noun = stepNoun.charAt(0).toUpperCase() + stepNoun.slice(1);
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
      <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 0.5, px: 3, pt: 2, pb: 1.5 }}>
        {(onBack || depth > 0) && (
          <Tooltip title="Back">
            <IconButton aria-label="Back" onClick={onBack ?? onClose} sx={{ ml: -1 }}>
              <Icon name="arrow_back" />
            </IconButton>
          </Tooltip>
        )}
        <Stack sx={{ flex: 1, minWidth: 0, gap: 0.5 }}>
          {breadcrumbs ? (
            <Breadcrumbs aria-label="Breadcrumb" separator="/" sx={{ color: 'text.secondary' }}>
              {breadcrumbs.map((label) => (
                <Typography key={label} variant="overline" sx={{ color: 'text.secondary' }}>
                  {label}
                </Typography>
              ))}
            </Breadcrumbs>
          ) : (
            <>
              {(inUrl || depth > 0) && <DrawerTrail crumb={crumb ?? kind} local={!inUrl} />}
              <Typography variant="overline" component="p" sx={{ color: 'text.secondary' }}>
                {scope ? `${kind} · ${scope}` : kind}
              </Typography>
            </>
          )}
          <Typography id={titleId} ref={heading} tabIndex={-1} variant="h6" component="h2" sx={{ outline: 'none' }}>
            {title}
          </Typography>
        </Stack>
        {(onPrevious || onNext) && (
          <Stack direction="row">
            <Tooltip title={`Previous ${noun}`}>
              <span>
                <IconButton aria-label={`Previous ${noun}`} onClick={onPrevious} disabled={!onPrevious}>
                  <Icon name="chevron_left" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={`Next ${noun}`}>
              <span>
                <IconButton aria-label={`Next ${noun}`} onClick={onNext} disabled={!onNext}>
                  <Icon name="chevron_right" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        )}
        <Tooltip title="Close">
          <IconButton aria-label="Close" onClick={onClose} sx={{ mr: -1 }}>
            <Icon name="close" />
          </IconButton>
        </Tooltip>
      </Stack>
      <Divider />
      {/* Focusable, so the keyboard can scroll it where it holds no control. */}
      <Box tabIndex={0} role="group" aria-labelledby={titleId} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 3, py: 2 }}>
        {children}
      </Box>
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
 * One surface in the app's detail drawer: a month, a list of issues, an alert. The header leads with its kind and
 * scope, then its title; Back shows when another surface is open under it, and returns to it as it was; the close
 * button and Escape close it. The body scrolls, and actions sit in a footer. Surfaces opened from one another stack.
 * Render it anywhere under a `DetailSlotContext` (`useDetailSlot`); with none, it opens as MUI's `Dialog`.
 *
 * @summary One surface in the detail drawer, with its header, trail, steps and actions.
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
        <IconButton aria-label="Close" onClick={frame.onClose} sx={{ position: 'absolute', right: (theme) => theme.spacing(1), top: (theme) => theme.spacing(1) }}>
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
