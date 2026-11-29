import { useId, useLayoutEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { Icon } from 'src/icons';
import { fitTabs } from './fitTabs';

/** One tab: its id, and its label in Title Case. */
export type TabStripTab = { id: string; label: string };

export type TabStripProps<T extends TabStripTab> = {
  /** The strip's accessible name. */
  label: string;
  /** The tabs, in order. */
  tabs: readonly T[];
  /** The open tab's id. */
  current: T['id'];
  /** Called with a tab's id when it is chosen, on the strip or in the menu. */
  onChoose: (next: T['id']) => void;
  /** The tabs' id prefix, which their panel shares (`tabId`, `panelId`). Default none: tabs that are pages have no panel. */
  idPrefix?: string;
};

/** The id of the tab `id`, for its panel's `aria-labelledby`. */
export const tabId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
/** The id of the panel the strip's tabs control. */
export const panelId = (prefix: string) => `${prefix}-panel`;

/**
 * A page's tabs on one row: MUI's `Tabs` with their line, at the width the page has. Tabs that don't fit fold into a
 * "+N" button, N being how many it holds, which opens them in a menu. With room for every tab there is no button, and
 * the open tab is never folded, so the strip always says where you are.
 *
 * @summary A page's tabs on one row, the ones that don't fit folding into a "+N" menu.
 * @import import { TabStrip } from 'src/components/TabStrip';
 */
export function TabStrip<T extends TabStripTab>({ label, tabs, current, onChoose, idPrefix }: TabStripProps<T>) {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState<number[]>(() => tabs.map((_, i) => i));
  const at = tabs.findIndex((t) => t.id === current);
  const labels = tabs.map((t) => t.label).join('|');
  // Fits the tabs from their measured widths (an invisible copy of the whole strip, the button at its end), again
  // whenever the row or the copy resizes (a font arriving).
  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) return;
    const fit = () => {
      const widths = Array.from(measure.querySelectorAll('[role="tab"]'), (tab) => tab.getBoundingClientRect().width);
      const moreWidth = measure.lastElementChild?.getBoundingClientRect().width ?? 0;
      const next = fitTabs({ widths, available: box.clientWidth, moreWidth, current: at });
      setShown((now) => (now.join() === next.join() ? now : next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [labels, at]);
  const folded = tabs.filter((_, i) => !shown.includes(i));
  const visible = tabs.filter((_, i) => shown.includes(i));
  const value = visible.some((t) => t.id === current) ? current : false;
  return (
    <Box ref={boxRef} sx={{ position: 'relative', minWidth: 0, overflow: 'hidden' }}>
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <Tabs value={value} onChange={(_, next: T['id']) => onChoose(next)} aria-label={label} sx={{ minWidth: 0 }}>
          {visible.map((t) => (
            <Tab key={t.id} value={t.id} label={t.label} {...(idPrefix && { id: tabId(idPrefix, t.id), 'aria-controls': panelId(idPrefix) })} />
          ))}
        </Tabs>
        {folded.length > 0 && (
          <>
            <Button
              color="inherit"
              aria-label={`+${folded.length} More Tabs`}
              aria-haspopup="menu"
              aria-controls={anchor ? menuId : undefined}
              aria-expanded={Boolean(anchor)}
              onClick={(event) => setAnchor(event.currentTarget)}
              endIcon={<Icon name="arrow_drop_down" />}
              sx={{ flexShrink: 0, color: 'text.secondary' }}
            >
              {`+${folded.length}`}
            </Button>
            <Menu id={menuId} anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
              {folded.map((t) => (
                <MenuItem
                  key={t.id}
                  onClick={() => {
                    setAnchor(null);
                    onChoose(t.id);
                  }}
                >
                  {t.label}
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
      </Stack>
      <Stack ref={measureRef} direction="row" aria-hidden inert sx={{ position: 'absolute', top: 0, left: 0, width: 'max-content', visibility: 'hidden', pointerEvents: 'none' }}>
        <Tabs value={false} sx={{ flexShrink: 0 }}>
          {tabs.map((t) => (
            <Tab key={t.id} value={t.id} label={t.label} sx={{ flexShrink: 0 }} />
          ))}
        </Tabs>
        <Button endIcon={<Icon name="arrow_drop_down" />} sx={{ flexShrink: 0 }}>{`+${tabs.length}`}</Button>
      </Stack>
    </Box>
  );
}
