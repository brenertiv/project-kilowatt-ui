import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import Accordion from '@mui/material/Accordion';
import Alert from '@mui/material/Alert';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Icon, type IconName } from '../icons';
import { DrawerHeader, DrawerTabs, type DrawerChip, type DrawerImage, type DrawerOrientation, type DrawerTab } from './drawerHeader';

/** How a field is edited, when it is: a text, number or date field, a select, a multiple select, a building's standing weekly hours, the exceptions to them, records linked to this one, or a property's areas. */
export type RecordFieldInput =
  | { kind: 'text' }
  | { kind: 'number'; unit?: string; min?: number }
  | { kind: 'date' }
  | { kind: 'select'; options: { value: string; label: string }[] }
  | { kind: 'multi'; options: { value: string; label: string }[] }
  | { kind: 'hours' }
  | { kind: 'exceptions' }
  /**
   * Records linked to this one, as a list: each chosen one with a `remove` button, then a search (`search` is its
   * label) over the rest, each with an `add` button. `detail` is an option's second line (where a meter is mapped
   * now); `empty` reads while none is chosen. The value is the chosen options' values.
   */
  | { kind: 'links'; options: { value: string; label: string; detail?: string }[]; add: string; remove: string; search: string; empty: string }
  /** A property's areas, a row each, floor by floor: `types` are the Type select's options under their groups; `locked` says, by row id, why a row can't be removed. The value is `RecordAreaRow[]`. */
  | { kind: 'areas'; types: { value: string; label: string; group: string }[]; locked: Record<string, string> };

/** One area in an `areas` input: `floor` is the heading its row sits under; a row being added has no `id` and takes a `floorNumber`; `area` is its size in sq ft, `null` for none on record. */
export type RecordAreaRow = { id?: string; name: string; floor: string; floorNumber?: number; type: string; area: number | null };

/** A day's opening and closing times, as `HH:MM`. */
export type HoursSpan = { open: string; close: string };
/** A day of the week, as the key of its hours in `WeeklyHours`. */
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
/** A building's standing week: each day's hours, `null` closed. */
export type WeeklyHours = Record<Weekday, HoursSpan | null>;
/** A one-off exception to the weekly hours: a date (`YYYY-MM-DD`), what it is ("Thanksgiving"), and the hours that day, `null` closed. */
export type HoursException = { date: string; name: string; hours: HoursSpan | null };

/** A field's value as recorded: a string (a date as `YYYY-MM-DD`), a number, the chosen values of a multiple select or links, the standing weekly hours, the exceptions to them, a property's areas, or `null` for nothing on record. */
export type RecordFieldValue = string | number | string[] | HoursException[] | WeeklyHours | RecordAreaRow[] | null;

/** A link from a field's value: another record, which opens in the same drawer, or a page. */
export type RecordLink = {
  /** The link's text: the record's or page's name. */
  label: string;
  /** Opens the record or page. The drawer asks about unsaved changes first. */
  onOpen: () => void;
};

export type RecordField = {
  id: string;
  label: string;
  /** The value as recorded, for the form. */
  value: RecordFieldValue;
  /** The value as it reads: formatted for the locale, with its unit, or a dash for nothing on record. */
  display: string;
  /** The line under the value, saying where it came from: `Surveyed Mar 4, 2025`, `Changed by Avery Lin, Oct 2, 2025, 3:14 PM`. */
  provenance: string;
  /** How the field is edited; a field without one is read only, and shows as text in the group's form. */
  input?: RecordFieldInput;
  /** Asks whoever may edit to confirm or correct the value, with Confirm and Correct on its row. */
  confirm?: boolean;
  /** Makes the value a link that opens what it names: a meter's page, the bill behind a charge. Default none: the value is text. */
  link?: RecordLink;
  /** Objects the value names, each a link under it that opens its own record or page: an area's accounts and meters, its tenant. Default none. */
  links?: RecordLink[];
  /** Images the value is, shown under it: the property's photos, a logo. Each needs its `alt`. Default none. */
  media?: { src: string; alt: string }[];
  /**
   * A warning under the field's input in the group's form, given the value typed and the rest of the form (field id to
   * value): what the change will do, such as a floor area past the building's. Shown once the field changes and while
   * it returns text; it doesn't stop the save. Default none.
   */
  warning?: (value: RecordFieldValue, draft: Record<string, RecordFieldValue>) => string | undefined;
};

export type RecordGroup = {
  id: string;
  /** The group's heading, in sentence case: `Building details`. */
  label: string;
  fields: RecordField[];
  /** Whether the person may edit this group. A group they can't edit keeps a disabled Edit with `cannotEditReason` in its tooltip. */
  editable: boolean;
  /** Why the group can't be edited, for the disabled Edit's tooltip. */
  cannotEditReason?: string;
  /** A destructive warning before the form opens, for a group whose values editing replaces (values recorded on a survey). */
  editWarning?: { title: string; text: string; confirmLabel: string };
  /** Saves the group itself, for a group whose fields are another record's (a property's areas are records of their own): Save calls it with the changes in place of the drawer's `onSave`. Default none. */
  save?: (changes: RecordChange[]) => void;
};

export type RecordActivityEntry = {
  /** When, in milliseconds since the epoch. */
  at: number;
  /** Who. */
  by: string;
  /** What happened, as a sentence. */
  text: string;
};

/** The object the drawer shows: its name, what kind it is, its groups of fields and its history. */
export type RecordDrawerRecord = {
  id: string;
  name: string;
  /** The kind of object, for the first chip above the name: `Property`. */
  kind: string;
  groups: RecordGroup[];
  /** The record's history, newest first. */
  activity: RecordActivityEntry[];
  /** Draws the first group as it is and every other group as a closed accordion; a group being edited stays open. Defaults to false, plain sections. */
  accordions?: boolean;
};

/** One field's new value, from a group's Save. */
export type RecordChange = { fieldId: string; value: RecordFieldValue };

export type RecordDrawerProps = {
  /** The object to show. Pass the updated record after a save, with the changed values and their new provenance. */
  record: RecordDrawerRecord;
  /** Called by Close, and by Escape, after the person decides about unsaved changes. */
  onClose: () => void;
  /** Called with a group and the fields that changed, none if nothing did, unless the group has its own `save`. Say what the save reaches elsewhere in a `Snackbar`. */
  onSave: (group: RecordGroup, changes: RecordChange[]) => void;
  /** Called by a field's Confirm. Default none: fields marked `confirm` show no Confirm and Correct. */
  onConfirm?: (field: RecordField) => void;
  /** The way through to the object's own page, an outlined button in the header's controls row beside Close: `{ label: 'View Property', onClick }`. Default none. */
  action?: { label: string; onClick: () => void };
  /** Chips after the kind, above the name: the object's qualities, such as its status. Three chips show, the rest fold into "+n". Default none. */
  chips?: DrawerChip[];
  /** The kind's icon, beside the name where the object has no `image`. Default none. */
  icon?: IconName;
  /** The object's own picture beside its name: a photo, a person's avatar, a company's logo. Default none. */
  image?: DrawerImage;
  /** Where the object is, under its name: a map pin, its property and the object it is on, each a link to its page. Default none. */
  orientation?: DrawerOrientation;
  /** What needs attention on the object, such as its open alerts and issues as `Alert`s, at the top of the header, above its chips. Default none. */
  warnings?: ReactNode;
  /** Returns to what the drawer showed before, in place of Previous and Next. The drawer asks about unsaved changes first. Default none. */
  onBack?: () => void;
  /** What Back returns to, as the button says it: "Back to {backLabel}". Default "Back". */
  backLabel?: string;
  /** Steps to the previous record of the list the drawer was opened from. The drawer asks about unsaved changes first. Default none. */
  onPrevious?: () => void;
  /** Steps to the next record of the list. Default none. */
  onNext?: () => void;
  /** What Previous and Next step through, capitalized: `'Meter'`. Default `'Record'`. */
  stepNoun?: string;
  /** The object's main action (Fix Login, Open PDF), as an outlined button above the groups, for a drawer whose header `action` is the way through to the object's page. The drawer asks about unsaved changes first. Default none. */
  mainAction?: { label: string; onClick: () => void };
  /** Content above the groups, such as an `Alert` that edits are simulated. Default none. */
  notice?: ReactNode;
  /** A group's id to open ready to edit, for a link that goes straight to a value to fix. Default none. */
  initialEdit?: string;
};

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const same = (a: RecordFieldValue, b: RecordFieldValue) => JSON.stringify(a) === JSON.stringify(b);
const isExceptions = (value: RecordFieldValue): value is HoursException[] => Array.isArray(value) && value.every((item) => typeof item === 'object');

const isWeek = (value: RecordFieldValue): value is WeeklyHours => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const weekdays: { day: Weekday; label: string }[] = [
  { day: 'mon', label: 'Monday' },
  { day: 'tue', label: 'Tuesday' },
  { day: 'wed', label: 'Wednesday' },
  { day: 'thu', label: 'Thursday' },
  { day: 'fri', label: 'Friday' },
  { day: 'sat', label: 'Saturday' },
  { day: 'sun', label: 'Sunday' },
];
const emptyWeek: WeeklyHours = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };

type Draft = Record<string, RecordFieldValue>;

/**
 * One object as a record. Its header is the one every drawer shares: the controls (Back, or Previous and Next; the way
 * to the object's page; Close), what needs attention, the kind and qualities as chips above the name, and where the
 * object is. Under it, Details and Activity: groups of fields, each value with the line saying where it came from, and
 * the object's history. Each group has an Edit that turns only that group into a form, with Cancel and Save under it. One
 * group edits at a time; closing, switching tabs or editing another group with unsaved changes asks first, and a group
 * with an `editWarning` (values recorded on a survey) asks before the form opens. Opening it moves focus to the name;
 * Escape closes it. Put it in `AppShell`'s `detail`, which floats it over the page inside the frame, or in a `Drawer`.
 *
 * @summary An object's record beside the page: grouped fields with their provenance, edited one group at a time.
 * @import import { RecordDrawer } from 'src/components/RecordDrawer';
 */
export function RecordDrawer({
  record,
  onClose,
  onSave,
  onConfirm,
  action,
  mainAction,
  notice,
  initialEdit,
  chips = [],
  icon,
  image,
  orientation,
  warnings,
  onBack,
  backLabel,
  onPrevious,
  onNext,
  stepNoun = 'Record',
}: RecordDrawerProps) {
  const id = useId();
  const [tab, setTab] = useState<DrawerTab>('details');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [warning, setWarning] = useState<RecordGroup | null>(null);
  /** What to do once the person decides about their unsaved changes. */
  const [pending, setPending] = useState<(() => void) | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Opened: focus moves to the record's name, so the page's focus doesn't stay behind the drawer.
  useEffect(() => {
    heading.current?.focus();
  }, [record.id]);

  const startEdit = (group: RecordGroup) => {
    setDraft(Object.fromEntries(group.fields.filter((f) => f.input).map((f) => [f.id, f.value])));
    setEditing(group.id);
  };
  const dirty = () => {
    const group = record.groups.find((g) => g.id === editing);
    return Boolean(group && group.fields.some((f) => f.input && !same(draft[f.id] ?? null, f.value)));
  };
  /** Runs `then` now, or after the person decides about unsaved changes. */
  const guard = (then: () => void) => {
    if (editing && dirty()) setPending(() => then);
    else then();
  };
  const requestEdit = (group: RecordGroup) => guard(() => (group.editWarning ? setWarning(group) : startEdit(group)));

  // The deep link's group opens ready to edit, once per record and group named, set while rendering as React
  // recommends for state that follows a prop, not on every rerender of the record.
  const editKey = initialEdit && `${record.id}:${initialEdit}`;
  const [openedKey, setOpenedKey] = useState<string | undefined>(undefined);
  if (editKey && editKey !== openedKey) {
    setOpenedKey(editKey);
    const group = record.groups.find((g) => g.id === initialEdit);
    if (group?.editable) (group.editWarning ? setWarning : startEdit)(group);
  }

  const cancel = () => {
    setEditing(null);
    setDraft({});
  };
  const save = (group: RecordGroup) => {
    const changes = group.fields.filter((f) => f.input && !same(draft[f.id] ?? null, f.value)).map((f) => ({ fieldId: f.id, value: draft[f.id] ?? null }));
    cancel();
    if (group.save) group.save(changes);
    else onSave(group, changes);
  };
  const requestClose = () => guard(onClose);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !warning && !pending) {
      event.stopPropagation();
      requestClose();
    }
  };

  return (
    <Stack onKeyDown={onKeyDown} sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <DrawerHeader
        title={record.name}
        headingRef={heading}
        image={image}
        icon={icon}
        chips={[{ label: record.kind }, ...chips]}
        orientation={orientation}
        notice={warnings}
        onBack={onBack && (() => guard(onBack))}
        backLabel={backLabel}
        onPrevious={onPrevious && (() => guard(onPrevious))}
        onNext={onNext && (() => guard(onNext))}
        stepNoun={stepNoun}
        viewPage={action && { label: action.label, onClick: () => guard(action.onClick) }}
        onClose={requestClose}
        closeLabel="Close Record"
        divider={false}
      />
      <DrawerTabs value={tab} onChange={(next) => guard(() => setTab(next))} activityCount={record.activity.length} idBase={`${id}-tab`} panelId={`${id}-panel`} />
      <Box role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${tab}`} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 2 }}>
        {tab === 'details' ? (
          <Stack sx={{ gap: 3 }}>
            {notice}
            {mainAction && (
              <Box>
                <Button variant="outlined" onClick={() => guard(mainAction.onClick)}>
                  {mainAction.label}
                </Button>
              </Box>
            )}
            {record.accordions ? (
              <>
                {record.groups.slice(0, 1).map((group) => (
                  <GroupView
                    key={group.id}
                    group={group}
                    editing={editing === group.id}
                    draft={draft}
                    setDraft={setDraft}
                    onEdit={() => requestEdit(group)}
                    onSave={() => save(group)}
                    onCancel={cancel}
                    onConfirm={onConfirm}
                    onFollow={(link) => guard(link.onOpen)}
                  />
                ))}
                {record.groups.length > 1 && (
                  <Box>
                    {record.groups.slice(1).map((group, i) => (
                      <GroupAccordion key={`${record.id}-${group.id}`} label={group.label} following={i > 0} defaultExpanded={false} forceOpen={editing === group.id}>
                        <GroupView
                          group={group}
                          editing={editing === group.id}
                          draft={draft}
                          setDraft={setDraft}
                          onEdit={() => requestEdit(group)}
                          onSave={() => save(group)}
                          onCancel={cancel}
                          onConfirm={onConfirm}
                          onFollow={(link) => guard(link.onOpen)}
                          titled={false}
                        />
                      </GroupAccordion>
                    ))}
                  </Box>
                )}
              </>
            ) : (
              record.groups.map((group) => (
                <GroupView
                  key={group.id}
                  group={group}
                  editing={editing === group.id}
                  draft={draft}
                  setDraft={setDraft}
                  onEdit={() => requestEdit(group)}
                  onSave={() => save(group)}
                  onCancel={cancel}
                  onConfirm={onConfirm}
                  onFollow={(link) => guard(link.onOpen)}
                />
              ))
            )}
          </Stack>
        ) : (
          <ActivityView entries={record.activity} />
        )}
      </Box>
      <ConfirmDialog
        open={Boolean(warning)}
        title={warning?.editWarning?.title ?? ''}
        text={warning?.editWarning?.text ?? ''}
        cancelLabel="Cancel"
        confirmLabel={warning?.editWarning?.confirmLabel ?? ''}
        onCancel={() => setWarning(null)}
        onConfirm={() => {
          if (warning) startEdit(warning);
          setWarning(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(pending)}
        title="Discard unsaved changes?"
        text="What you changed in this group hasn’t been saved."
        cancelLabel="Keep Editing"
        confirmLabel="Discard"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          const then = pending;
          setPending(null);
          cancel();
          then?.();
        }}
      />
    </Stack>
  );
}

/** A destructive confirmation: MUI's `Dialog` as documented, the safe choice first and the destructive one in `error`. */
function ConfirmDialog({ open, title, text, cancelLabel, confirmLabel, onCancel, onConfirm }: { open: boolean; title: string; text: string; cancelLabel: string; confirmLabel: string; onCancel: () => void; onConfirm: () => void }) {
  const id = useId();
  return (
    <Dialog open={open} onClose={onCancel} aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`} maxWidth="xs" fullWidth>
      <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id={`${id}-text`}>{text}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>{cancelLabel}</Button>
        <Button color="error" variant="contained" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

type GroupViewProps = {
  group: RecordGroup;
  editing: boolean;
  draft: Draft;
  setDraft: (next: Draft) => void;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onConfirm?: (field: RecordField) => void;
  onFollow: (link: RecordLink) => void;
  /** Whether the group draws its own title; an accordion's summary carries it instead. Default true. */
  titled?: boolean;
};

/** A record section as an outlined accordion; one that follows another leaves the shared edge to it, as the figure explanations do. */
function GroupAccordion({ label, following, defaultExpanded, forceOpen, children }: { label: string; following: boolean; defaultExpanded: boolean; forceOpen: boolean; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(defaultExpanded);
  return (
    <Accordion disableGutters variant="outlined" expanded={open || forceOpen} onChange={(_, next) => setOpen(next)} sx={following ? { borderTop: 0 } : undefined}>
      <AccordionSummary expandIcon={<Icon name="expand_more" />} aria-controls={`${id}-content`} id={`${id}-header`}>
        {/* MUI's summary is already a heading (h3); the label is its text. */}
        <Typography variant="subtitle2" component="span">
          {label}
        </Typography>
      </AccordionSummary>
      <AccordionDetails id={`${id}-content`} aria-labelledby={`${id}-header`} sx={{ pt: 0 }}>
        {children}
      </AccordionDetails>
    </Accordion>
  );
}

function GroupView({ group, editing, draft, setDraft, onEdit, onSave, onCancel, onConfirm, onFollow, titled = true }: GroupViewProps) {
  const hasInputs = group.fields.some((f) => f.input);
  const editButton = (
    <Button startIcon={<Icon name="edit" />} disabled={!group.editable} onClick={onEdit} aria-label={`Edit ${group.label}`}>
      Edit
    </Button>
  );
  return (
    // In an accordion the details are already a region named by the summary, so the group isn't another.
    <Stack {...(titled && { component: 'section', 'aria-label': group.label })} sx={{ gap: 1 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: titled ? 'space-between' : 'flex-end', gap: 1, '&:empty': { display: 'none' } }}>
        {titled && (
          <Typography variant="subtitle2" component="h3">
            {group.label}
          </Typography>
        )}
        {hasInputs &&
          !editing &&
          // A disabled button fires no events, so the tooltip wraps it (MUI → Tooltip → Disabled elements).
          (group.editable || !group.cannotEditReason ? (
            editButton
          ) : (
            <Tooltip title={group.cannotEditReason}>
              <span>{editButton}</span>
            </Tooltip>
          ))}
      </Stack>
      {editing ? (
        <Stack
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
          sx={{ gap: 2 }}
        >
          {group.fields.map((field) =>
            field.input ? (
              <FieldForm key={field.id} field={field} input={field.input} draft={draft} setDraft={setDraft} />
            ) : (
              <div key={field.id}>
                <Typography variant="caption" component="p" color="textSecondary">
                  {field.label}
                </Typography>
                <Typography variant="body2" component="p">
                  {field.display}
                </Typography>
              </div>
            ),
          )}
          <Stack direction="row" sx={{ gap: 1, justifyContent: 'flex-end' }}>
            <Button onClick={onCancel}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save
            </Button>
          </Stack>
        </Stack>
      ) : (
        <Table aria-label={group.label} size="small">
          <TableBody>
            {group.fields.map((field) => (
              <TableRow key={field.id}>
                <TableCell component="th" scope="row" sx={{ color: 'text.secondary', width: '38%', verticalAlign: 'top', pl: 0 }}>
                  {field.label}
                </TableCell>
                <TableCell sx={{ pr: 0 }}>
                  {field.link ? (
                    <Link component="button" type="button" variant="body2" onClick={() => onFollow(field.link!)} sx={{ display: 'block', textAlign: 'start', fontVariantNumeric: 'tabular-nums' }}>
                      {field.display}
                    </Link>
                  ) : (
                    <Typography variant="body2" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {field.display}
                    </Typography>
                  )}
                  {field.media && field.media.length > 0 && (
                    <Stack direction="row" sx={{ gap: 1, my: 0.5, flexWrap: 'wrap' }}>
                      {field.media.map((image) => (
                        <Box key={image.src} component="img" src={image.src} alt={image.alt} sx={{ width: (t) => t.spacing(16), aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 1, display: 'block' }} />
                      ))}
                    </Stack>
                  )}
                  {field.links && field.links.length > 0 && (
                    <Stack component="ul" sx={{ listStyle: 'none', m: 0, p: 0, gap: 0.5 }}>
                      {field.links.map((link) => (
                        <li key={link.label}>
                          <Link component="button" type="button" variant="body2" onClick={() => onFollow(link)} sx={{ textAlign: 'start' }}>
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </Stack>
                  )}
                  <Typography variant="caption" component="p" color="textSecondary">
                    {field.provenance}
                  </Typography>
                  {field.confirm && group.editable && onConfirm && (
                    // Confirm or correct, on the value's own row.
                    <Stack direction="row" sx={{ gap: 1, mt: 0.5 }}>
                      <Button variant="outlined" startIcon={<Icon name="check" />} onClick={() => onConfirm(field)}>
                        Confirm
                      </Button>
                      <Button startIcon={<Icon name="edit" />} onClick={onEdit}>
                        Correct
                      </Button>
                    </Stack>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Stack>
  );
}

/** A field's input in the group's form, and its `warning` under it once the field has changed. */
function FieldForm({ field, input, draft, setDraft }: { field: RecordField; input: RecordFieldInput; draft: Draft; setDraft: (draft: Draft) => void }) {
  const value = draft[field.id] ?? null;
  const warning = !same(value, field.value) ? field.warning?.(value, draft) : undefined;
  return (
    <Stack sx={{ gap: 1 }}>
      <FieldInput field={field} input={input} value={value} onChange={(next) => setDraft({ ...draft, [field.id]: next })} />
      {warning && (
        <Alert severity="warning" role="status">
          {warning}
        </Alert>
      )}
    </Stack>
  );
}

function FieldInput({ field, input, value, onChange }: { field: RecordField; input: RecordFieldInput; value: RecordFieldValue; onChange: (value: RecordFieldValue) => void }) {
  switch (input.kind) {
    case 'text':
      return <TextField label={field.label} value={typeof value === 'string' ? value : ''} onChange={(event) => onChange(event.target.value)} fullWidth />;
    case 'number':
      return (
        <TextField
          label={field.label}
          type="number"
          value={typeof value === 'number' ? value : ''}
          onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
          fullWidth
          slotProps={{
            htmlInput: { min: input.min, inputMode: 'numeric' },
            input: input.unit ? { endAdornment: <InputAdornment position="end" sx={{ '& .MuiTypography-root': { whiteSpace: 'nowrap' } }}>{input.unit}</InputAdornment> } : undefined,
          }}
        />
      );
    case 'date':
      return <TextField label={field.label} type="date" value={typeof value === 'string' ? value : ''} onChange={(event) => onChange(event.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />;
    case 'select':
      return (
        <TextField select label={field.label} value={typeof value === 'string' ? value : ''} onChange={(event) => onChange(event.target.value)} fullWidth>
          {input.options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      );
    case 'multi': {
      const chosen = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
      return (
        <TextField
          select
          label={field.label}
          value={chosen}
          onChange={(event) => {
            const next = event.target.value as unknown as string | string[];
            onChange(typeof next === 'string' ? next.split(',').filter(Boolean) : next);
          }}
          fullWidth
          slotProps={{ select: { multiple: true, renderValue: (selected) => (selected as string[]).map((v) => input.options.find((o) => o.value === v)?.label ?? v).join(', ') || 'None' } }}
        >
          {input.options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              <Checkbox checked={chosen.includes(option.value)} sx={{ ml: -1 }} />
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      );
    }
    case 'hours':
      return <HoursInput label={field.label} value={isWeek(value) ? value : emptyWeek} onChange={onChange} />;
    case 'exceptions':
      return <ExceptionsInput label={field.label} value={isExceptions(value) ? value : []} onChange={onChange} />;
    case 'links':
      return <LinksInput label={field.label} input={input} value={Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []} onChange={onChange} />;
    case 'areas':
      return <AreasInput label={field.label} input={input} value={isAreaRows(value) ? value : []} onChange={onChange} />;
  }
}

/** A day's or an exception's open switch beside its name or state, then its opening and closing times, disabled while closed. */
function DayHours({ name, switchLabel, hours, onChange }: { name: string; switchLabel: string; hours: HoursSpan | null; onChange: (hours: HoursSpan | null) => void }) {
  return (
    <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
      <Box sx={{ width: (t) => t.spacing(14), display: 'flex', alignItems: 'center', gap: 1 }}>
        <Switch checked={Boolean(hours)} onChange={(event) => onChange(event.target.checked ? { open: '08:00', close: '18:00' } : null)} slotProps={{ input: { 'aria-label': switchLabel } }} />
        <Typography variant="body2">{name}</Typography>
      </Box>
      <TextField type="time" label="Opens" value={hours?.open ?? ''} disabled={!hours} onChange={(event) => hours && onChange({ ...hours, open: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} sx={{ flex: 1 }} />
      <TextField type="time" label="Closes" value={hours?.close ?? ''} disabled={!hours} onChange={(event) => hours && onChange({ ...hours, close: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} sx={{ flex: 1 }} />
    </Stack>
  );
}

/** The standing week: a row per day, each open or closed with its opening and closing times. */
function HoursInput({ label, value, onChange }: { label: string; value: WeeklyHours; onChange: (value: WeeklyHours) => void }) {
  return (
    <Stack component="fieldset" sx={{ gap: 1.5, border: 0, p: 0, m: 0 }}>
      <Typography component="legend" variant="caption" color="textSecondary" sx={{ mb: 1 }}>
        {label}
      </Typography>
      {weekdays.map(({ day, label: name }) => (
        <DayHours key={day} name={name.slice(0, 3)} switchLabel={`${name} open`} hours={value[day]} onChange={(hours) => onChange({ ...value, [day]: hours })} />
      ))}
    </Stack>
  );
}

/** The first day of next month, as `YYYY-MM-DD`: where a new exception starts, the commonest case being a holiday ahead. */
function firstOfNextMonth() {
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  return `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-01`;
}

/**
 * The one-off exceptions to the weekly hours: a row per date with what it is and its hours, or closed, Remove on each,
 * and Add Exception for another. A new one starts on the first day of next month, closed.
 */
function ExceptionsInput({ label, value, onChange }: { label: string; value: HoursException[]; onChange: (value: HoursException[]) => void }) {
  const set = (index: number, next: HoursException) => onChange(value.map((exception, i) => (i === index ? next : exception)));
  return (
    <Stack component="fieldset" sx={{ gap: 1.5, border: 0, p: 0, m: 0 }}>
      <Typography component="legend" variant="caption" color="textSecondary" sx={{ mb: 1 }}>
        {label}
      </Typography>
      {value.length === 0 && (
        <Typography variant="body2" color="textSecondary">
          No exceptions. Add one for a holiday or a closure.
        </Typography>
      )}
      {value.map((exception, index) => (
        <Stack key={index} sx={{ gap: 1.5 }}>
          <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
            <TextField type="date" label="Date" value={exception.date} onChange={(event) => set(index, { ...exception, date: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} sx={{ flex: 1 }} />
            <TextField label="Reason" value={exception.name} onChange={(event) => set(index, { ...exception, name: event.target.value })} sx={{ flex: 1 }} />
            <IconButton aria-label={`Remove the exception on ${exception.date}`} onClick={() => onChange(value.filter((_, i) => i !== index))}>
              <Icon name="delete" />
            </IconButton>
          </Stack>
          <DayHours name={exception.hours ? 'Open' : 'Closed'} switchLabel={`Open on ${exception.date}`} hours={exception.hours} onChange={(hours) => set(index, { ...exception, hours })} />
          {index < value.length - 1 && <Divider />}
        </Stack>
      ))}
      <Box>
        <Button startIcon={<Icon name="add" />} onClick={() => onChange([...value, { date: firstOfNextMonth(), name: '', hours: null }])}>
          Add Exception
        </Button>
      </Box>
    </Stack>
  );
}

/**
 * Records linked to this one (the meters mapped to an area): the chosen ones, each with its remove button, then a
 * search over the rest, each with its add button. Nothing is saved until the group is.
 */
function LinksInput({ label, input, value, onChange }: { label: string; input: Extract<RecordFieldInput, { kind: 'links' }>; value: string[]; onChange: (value: string[]) => void }) {
  const [term, setTerm] = useState('');
  const chosen = value.map((v) => input.options.find((o) => o.value === v)).filter((o) => o !== undefined);
  const words = term.trim().toLowerCase();
  const rest = input.options.filter((o) => !value.includes(o.value) && (!words || `${o.label} ${o.detail ?? ''}`.toLowerCase().includes(words)));
  const row = (option: { value: string; label: string; detail?: string }, action: string, onClick: () => void, last: boolean) => (
    <ListItem
      key={option.value}
      disableGutters
      divider={!last}
      secondaryAction={
        <Button onClick={onClick} aria-label={`${action} ${option.label}`}>
          {action}
        </Button>
      }
    >
      <ListItemText primary={option.label} secondary={option.detail} slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
    </ListItem>
  );
  return (
    <Stack component="fieldset" sx={{ gap: 1, border: 0, p: 0, m: 0, minWidth: 0 }}>
      <Typography component="legend" variant="caption" color="textSecondary" sx={{ mb: 1 }}>
        {label}
      </Typography>
      {chosen.length > 0 ? (
        <List disablePadding aria-label={label}>
          {chosen.map((o, i) => row(o, input.remove, () => onChange(value.filter((v) => v !== o.value)), i === chosen.length - 1))}
        </List>
      ) : (
        <Typography variant="body2" color="textSecondary">
          {input.empty}
        </Typography>
      )}
      <TextField
        label={input.search}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        fullWidth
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
      <List disablePadding aria-label={input.search} sx={{ maxHeight: (t) => t.spacing(30), overflowY: 'auto' }}>
        {rest.map((o, i) => row(o, input.add, () => onChange([...value, o.value]), i === rest.length - 1))}
        {rest.length === 0 && (
          <ListItem disableGutters>
            <ListItemText primary="No match" slotProps={{ primary: { variant: 'body2', color: 'textSecondary' } }} />
          </ListItem>
        )}
      </List>
    </Stack>
  );
}

const isAreaRows = (value: RecordFieldValue): value is RecordAreaRow[] => Array.isArray(value) && value.every((row) => typeof row === 'object' && row !== null && 'floor' in row);

/**
 * A property's areas, floor by floor: each row's Name, Type and Sq Ft, and a remove button, disabled with its reason on
 * a row the input locks. Add an Area adds a row under New, which also takes its floor. A name is required, and two
 * areas on a floor can't share one; the form doesn't save until both hold.
 */
function AreasInput({ label, input, value, onChange }: { label: string; input: Extract<RecordFieldInput, { kind: 'areas' }>; value: RecordAreaRow[]; onChange: (value: RecordAreaRow[]) => void }) {
  const set = (index: number, next: Partial<RecordAreaRow>) => onChange(value.map((row, i) => (i === index ? { ...row, ...next } : row)));
  const floorOf = (row: RecordAreaRow) => (row.id ? row.floor : `Floor ${row.floorNumber ?? ''}`);
  const clash = (row: RecordAreaRow, index: number) =>
    Boolean(row.name.trim()) && value.some((other, i) => i !== index && floorOf(other) === floorOf(row) && other.name.trim().toLowerCase() === row.name.trim().toLowerCase());
  const groups = [...new Set(input.types.map((t) => t.group))];
  const floors = [...new Set(value.filter((row) => row.id).map((row) => row.floor))];
  const fields = (row: RecordAreaRow, index: number) => {
    const named = row.name.trim() || 'the new area';
    const taken = clash(row, index);
    const reason = row.id ? input.locked[row.id] : undefined;
    const remove = (
      <IconButton aria-label={`Remove ${named}`} disabled={Boolean(reason)} onClick={() => onChange(value.filter((_, i) => i !== index))}>
        <Icon name="delete" />
      </IconButton>
    );
    const floorField = (
      <TextField
        label="Floor"
        type="number"
        required
        value={row.floorNumber ?? ''}
        onChange={(event) => set(index, { floorNumber: event.target.value === '' ? undefined : Number(event.target.value) })}
        slotProps={{ htmlInput: { min: 1, step: 1, inputMode: 'numeric', 'aria-label': `Floor of ${named}` } }}
        sx={{ flex: 1, minWidth: 0 }}
      />
    );
    const nameField = (
      <TextField
        label="Name"
        required
        value={row.name}
        error={taken}
        helperText={taken ? 'Already on this floor' : undefined}
        onChange={(event) => set(index, { name: event.target.value })}
        slotProps={{
          htmlInput: {
            'aria-label': row.id ? `Name of ${named}` : 'Name of the new area',
            // The form's own validation holds the save while a name repeats on its floor.
            ref: (el: HTMLInputElement | null) => el?.setCustomValidity(taken ? 'Another area on this floor has this name.' : ''),
          },
        }}
        sx={{ flex: 2, minWidth: 0 }}
      />
    );
    const typeField = (
      <TextField
        select
        label="Type"
        required
        value={row.type}
        onChange={(event) => set(index, { type: event.target.value })}
        slotProps={{ htmlInput: { 'aria-label': `Type of ${named}` } }}
        sx={{ flex: 2, minWidth: 0 }}
      >
        {groups.flatMap((group) => [
          <ListSubheader key={`group-${group}`}>{group}</ListSubheader>,
          ...input.types
            .filter((t) => t.group === group)
            .map((t) => (
              <MenuItem key={t.value} value={t.value}>
                {t.label}
              </MenuItem>
            )),
        ])}
      </TextField>
    );
    const sizeField = (
      <TextField
        label="Sq Ft"
        type="number"
        value={row.area ?? ''}
        onChange={(event) => set(index, { area: event.target.value === '' ? null : Number(event.target.value) })}
        slotProps={{ htmlInput: { min: 0, inputMode: 'numeric', 'aria-label': `Square feet of ${named}` } }}
        sx={{ flex: 1.5, minWidth: 0 }}
      />
    );
    // A disabled button fires no events, so the tooltip wraps it (MUI → Tooltip → Disabled elements).
    const removeButton = reason ? (
      <Tooltip title={reason}>
        <span>{remove}</span>
      </Tooltip>
    ) : (
      remove
    );
    const line = { gap: 1, alignItems: 'flex-start' };
    // An area on record reads on one line under its floor; a new one also takes its floor, so it has two.
    return row.id ? (
      <Stack key={row.id} direction="row" sx={line}>
        {nameField}
        {typeField}
        {sizeField}
        {removeButton}
      </Stack>
    ) : (
      <Stack key={`new-${index}`} sx={{ gap: 1.5 }}>
        <Stack direction="row" sx={line}>
          {floorField}
          {nameField}
          {removeButton}
        </Stack>
        <Stack direction="row" sx={line}>
          {typeField}
          {sizeField}
        </Stack>
      </Stack>
    );
  };
  const added = value.map((row, index) => ({ row, index })).filter(({ row }) => !row.id);
  return (
    <Stack component="fieldset" sx={{ gap: 2, border: 0, p: 0, m: 0, minWidth: 0 }}>
      <Typography component="legend" variant="caption" color="textSecondary" sx={{ mb: 1 }}>
        {label}
      </Typography>
      {value.length === 0 && (
        <Typography variant="body2" color="textSecondary">
          No areas on record.
        </Typography>
      )}
      {floors.map((floor) => (
        <Stack key={floor} sx={{ gap: 1.5 }}>
          <Typography variant="subtitle2" component="h4">
            {floor}
          </Typography>
          {value.map((row, index) => (row.id && row.floor === floor ? fields(row, index) : null))}
        </Stack>
      ))}
      {added.length > 0 && (
        <Stack sx={{ gap: 1.5 }}>
          <Typography variant="subtitle2" component="h4">
            New
          </Typography>
          {added.map(({ row, index }) => fields(row, index))}
        </Stack>
      )}
      <Box>
        <Button startIcon={<Icon name="add" />} onClick={() => onChange([...value, { name: '', floor: '', floorNumber: 1, type: '', area: null }])}>
          Add an Area
        </Button>
      </Box>
    </Stack>
  );
}

function ActivityView({ entries }: { entries: RecordActivityEntry[] }) {
  if (entries.length === 0) {
    return (
      <Typography variant="body2" color="textSecondary">
        Nothing has happened to this record yet.
      </Typography>
    );
  }
  return (
    <List disablePadding aria-label="Activity">
      {entries.map((entry, index) => (
        <ListItem key={`${entry.at}-${index}`} disableGutters divider={index < entries.length - 1} sx={{ alignItems: 'flex-start' }}>
          <ListItemText primary={entry.text} secondary={`${entry.by} · ${dateTime.format(new Date(entry.at))}`} slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
        </ListItem>
      ))}
    </List>
  );
}
