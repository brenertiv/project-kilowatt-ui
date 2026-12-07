import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { Icon } from '../icons';
import { AgentIcon } from './AgentIcon';
import { useElementHeight } from './pageScroll';
import { shortNote, type NextStepProps } from './NextStep';

/** What a page has to say: the note the header shows, the whole state it was shortened from, and what to do first. */
export type PageNoteText = { note: string; state: string; step?: string };

/**
 * How a page hands its note to the app, which provides it round its pages; the call returns the one that takes it back.
 *
 * @summary The app's side of a page's note: receives it, and takes it back when the page goes.
 * @import import { PageNoteHost } from 'src/components/PageNote';
 */
export const PageNoteHost = createContext<{ notice: (note: PageNoteText) => () => void }>({ notice: () => () => {} });

/** A note with nothing to do, as `NextStep` words it: nothing to recommend. */
const nothingToDo = (state: string) => /^Nothing to do here\b/.test(state);

/**
 * A page's note for the header, in place of a `NextStep` bar. It draws nothing: it hands the note to `PageNoteHost`,
 * unless the note says there is nothing to do.
 *
 * @summary Hands a page's note to the app's header.
 * @import import { PageNote } from 'src/components/PageNote';
 */
export function PageNote({ state, summary, step }: Pick<NextStepProps, 'state' | 'summary'> & {
  /** What to do first, in a sentence, under the note in the open card. Default none. */
  step?: string;
}) {
  const { notice } = useContext(PageNoteHost);
  const note = summary ?? shortNote(state);
  const recommended = !nothingToDo(state);
  useEffect(() => (recommended ? notice({ note, state, step }) : undefined), [recommended, note, state, step, notice]);
  return null;
}

/**
 * The app's state for `PageNoteHost`: `notice` to provide, and `note`, the latest note a page handed in, for
 * `PageNoteButton`.
 *
 * @summary Holds the notes pages hand in; the latest is the one to show.
 * @import import { usePageNotes } from 'src/components/PageNote';
 */
export function usePageNotes() {
  const [notes, setNotes] = useState<(PageNoteText & { key: number })[]>([]);
  const next = useRef(0);
  const notice = useCallback((note: PageNoteText) => {
    const key = next.current++;
    setNotes((list) => [...list, { ...note, key }]);
    return () => setNotes((list) => list.filter((item) => item.key !== key));
  }, []);
  const latest = notes[notes.length - 1];
  return { notice, note: latest ? { note: latest.note, state: latest.state, step: latest.step } : undefined };
}

export type PageNoteButtonProps = {
  /** The page's note, from `usePageNotes`. Key the button by the note's `state`, so another page's note starts closed. */
  note: PageNoteText;
  /** Called when the open note is pressed: open the app's assistant on the whole `state`, and `step` if there is one. */
  onAsk: (note: PageNoteText) => void;
  /** Called by Dismiss, which turns page recommendations off: give the person the setting that turns them back on. */
  onDismiss: () => void;
};

/**
 * The header's agent button: the page's note, closed to the agent's 26px mark alone, in an icon button's 40px square,
 * until it's hovered, focused or tapped. Opening, it takes its fill and edge and widens leftwards over the header with
 * the note on one line, and `step` under it in `text.secondary`; once it has, the note may take a second line, the step
 * up to three, and the card grows down over the page. Its slot in the row stays the closed square, so nothing beside it
 * moves. Pressing the
 * open note asks the assistant about it (on a touch screen the first tap opens it); Dismiss sits at its top right.
 * Put it in `AppShell`'s `headerEnd`, first, while the page has a note and the person has recommendations on.
 *
 * @summary The header's agent button, which opens over the row to show the page's note, with Dismiss.
 * @import import { PageNoteButton } from 'src/components/PageNote';
 */
export function PageNoteButton({ note, onAsk, onDismiss }: PageNoteButtonProps) {
  const theme = useTheme();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || focused || pinned;
  const touch = useRef(false);
  // Once the card has widened, the note may wrap; then the card takes the row's height.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(open), open ? theme.transitions.duration.shorter : 0);
    return () => window.clearTimeout(timer);
  }, [open, theme.transitions.duration.shorter]);
  const { measure, height: slotHeight } = useElementHeight<HTMLElement>();
  const row = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState<number>();
  useLayoutEffect(() => {
    // The row's height plus the card's top and bottom border.
    setCardHeight(settled && row.current ? Math.max(row.current.scrollHeight + 2, slotHeight) : undefined);
  }, [settled, note.note, note.step, slotHeight]);
  const oneLine = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const;
  const twoLines = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as const;
  const threeLines = { ...twoLines, WebkitLineClamp: 3 } as const;
  return (
    <Box
      ref={measure}
      role="status"
      aria-label="Page recommendation"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setPinned(false);
          (document.activeElement as HTMLElement | null)?.blur();
        }
      }}
      sx={{
        position: 'relative',
        flexShrink: 0,
        // The slot in the header's row stays an icon button's square, open or not, so nothing beside it moves.
        width: (t) => t.spacing(5),
        height: (t) => t.spacing(5),
      }}
    >
      {/* Anchored to the slot's right edge, it widens leftwards over the content beside it, and grows down over the page when a
          second line makes it taller. Above the page header's sticky bar, which is on the `appBar` layer. */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: (t) => t.spacing(open ? 40.5 : 5),
          maxWidth: (t) => `calc(100vw - ${t.spacing(4)})`,
          height: cardHeight ?? '100%',
          // Collapsing, it still overlaps its neighbours until it has narrowed, so it stays above them.
          zIndex: open ? 'tooltip' : 1,
          overflow: 'hidden',
          // Closed it is the mark alone, as the header's other buttons are; the fill and the edge come with the card.
          bgcolor: open ? 'background.level3' : 'transparent',
          border: 1,
          borderColor: open ? 'border.level0' : 'transparent',
          borderRadius: 1,
          transition: (t) => t.transitions.create(['width', 'height'], { duration: t.transitions.duration.shorter, easing: t.transitions.easing.easeOut }),
        }}
      >
        <Stack ref={row} direction="row" sx={{ alignItems: 'center', minHeight: slotHeight ? slotHeight - 2 : undefined }}>
          <ButtonBase
            aria-expanded={open}
            aria-label={open ? `Ask Enertiv about this Enertiv Agent note: ${[note.note, note.step].filter(Boolean).join(' ')}` : 'Show Enertiv Agent'}
            onPointerDown={(e) => {
              touch.current = e.pointerType === 'touch';
            }}
            onClick={() => {
              if (!open || (touch.current && !pinned)) {
                setPinned(true);
                return;
              }
              setPinned(false);
              onAsk(note);
            }}
            sx={{ alignSelf: 'stretch', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 0.5, flex: 1, minWidth: 0, borderRadius: 1, textAlign: 'start', '&.Mui-focusVisible': { bgcolor: 'action.focus' } }}
          >
            {/* The mark, centred in the closed square and held at the top, so a second line grows below it. */}
            <Box sx={{ alignSelf: 'flex-start', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', width: slotHeight ? slotHeight - 2 : undefined, height: slotHeight ? slotHeight - 2 : undefined }}>
              <AgentIcon size={26} />
            </Box>
            {open && (
              // 12px over and under the text, so the card's foot clears the header's divider.
              <Stack sx={{ flex: 1, minWidth: 0, gap: 0.5, py: 1.5 }}>
                <Typography variant="caption" component="span" color="textSecondary" noWrap sx={{ lineHeight: 'normal' }}>
                  Enertiv Agent
                </Typography>
                <Typography variant="body2" component="span" title={note.note} sx={{ ...(settled ? twoLines : oneLine), lineHeight: 1.35, color: 'text.primary' }}>
                  {note.note}
                </Typography>
                {/* What to do first, under what stands out. */}
                {note.step && (
                  <Typography variant="body2" component="span" title={note.step} sx={{ ...(settled ? threeLines : oneLine), lineHeight: 1.35, color: 'text.secondary' }}>
                    {note.step}
                  </Typography>
                )}
              </Stack>
            )}
          </ButtonBase>
          {open && (
            <Box sx={{ pt: 0.75, px: 0.75, flex: 'none', display: 'flex', alignSelf: 'flex-start' }}>
              <Tooltip title="Dismiss and Turn Off Page Recommendations">
                <IconButton aria-label="Dismiss and Turn Off Page Recommendations" onClick={onDismiss} sx={{ p: 0.25, color: 'text.primary' }}>
                  <Icon name="close_small" />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
