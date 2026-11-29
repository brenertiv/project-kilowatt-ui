import { Fragment, useState } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { Icon } from '../icons';
import { groupToggled, isEmptyOption, toggled, type FilterGroup, type FilterOption } from './filterModel';

const whole = new Intl.NumberFormat();

function Count({ count }: { count?: number }) {
  if (count === undefined) return null;
  return (
    <Typography variant="body2" component="span" color="textSecondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {whole.format(count)}
    </Typography>
  );
}

export type ChecklistFilterProps<T extends string> = {
  /** The filter's name: the list's accessible name, and its search's. */
  label: string;
  /** The options, in order. */
  options: readonly FilterOption<T>[];
  /** The options chosen; none is every option. */
  value: readonly T[];
  /** Called with the options chosen; every option chosen comes back as none. */
  onChange: (next: T[]) => void;
  /** What nothing chosen reads as: "All Property Types". */
  allLabel: string;
  /** Show the search over the list. Default: only past eight options. */
  search?: boolean;
  /** Groups listed first: ticking one chooses its options, unticking it unchooses them. Default none. */
  groups?: readonly FilterGroup<T>[];
};

/**
 * Pick several, the default control: a checklist, with a search over it past eight options. Nothing ticked is every
 * option, said over the list; Clear sets it back. An option with no rows is disabled, not hidden.
 *
 * @summary A filter's checklist, with a count per option.
 * @import import { ChecklistFilter } from 'src/components/FilterControls';
 */
export function ChecklistFilter<T extends string>({ label, options, value, onChange, allLabel, search, groups = [] }: ChecklistFilterProps<T>) {
  const [query, setQuery] = useState('');
  const searchable = search ?? options.length > 8;
  const all = options.map((o) => o.value);
  const shown = query ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())) : options;
  const rowSx = { display: 'flex', alignItems: 'center', gap: 1, pr: 1, borderRadius: 1 };
  return (
    <Stack sx={{ gap: 1 }}>
      {searchable && (
        <TextField
          placeholder={`Search ${label}`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          slotProps={{ htmlInput: { 'aria-label': `Search ${label}` }, input: { startAdornment: <InputAdornment position="start"><Icon name="search" /></InputAdornment> } }}
        />
      )}
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Typography variant="body2" color="textSecondary">
          {value.length ? `${whole.format(value.length)} of ${whole.format(options.length)} chosen` : allLabel}
        </Typography>
        {value.length > 0 && (
          <Link component="button" type="button" variant="body2" onClick={() => onChange([])}>
            Clear
          </Link>
        )}
      </Stack>
      <Box role="group" aria-label={label} sx={{ maxHeight: (t) => t.spacing(36), overflowY: 'auto', mx: -1 }}>
        {!query &&
          groups.map((group, index) => {
            const on = group.values.filter((v) => value.includes(v)).length;
            return (
              <Box component="label" key={group.id} sx={{ ...rowSx, cursor: 'pointer', borderBottom: index === groups.length - 1 ? 1 : 0, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                <Checkbox checked={on === group.values.length} indeterminate={on > 0 && on < group.values.length} onChange={() => onChange(groupToggled(value, group, all))} />
                <Box sx={{ flex: 1, minWidth: 0, py: 0.5 }}>
                  <Typography variant="body2">{group.label}</Typography>
                  <Typography variant="caption" component="p" color="textSecondary">
                    {group.values.map((v) => options.find((o) => o.value === v)?.label ?? v).join(', ')}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        {shown.map((option) => {
          const chosen = value.includes(option.value);
          const disabled = isEmptyOption(option, chosen);
          return (
            <Box component="label" key={option.value} sx={{ ...rowSx, cursor: disabled ? 'default' : 'pointer', color: disabled ? 'text.disabled' : undefined, '&:hover': { bgcolor: disabled ? undefined : 'action.hover' } }}>
              <Checkbox checked={chosen} disabled={disabled} onChange={() => onChange(toggled(value, option.value, all))} />
              {option.icon && <Icon name={option.icon} sx={{ color: 'text.secondary' }} />}
              <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>
                {option.label}
              </Typography>
              <Count count={option.count} />
            </Box>
          );
        })}
        {shown.length === 0 && (
          <Typography variant="body2" role="status" color="textSecondary" sx={{ px: 1, py: 1 }}>
            No {label.toLowerCase()} match “{query}”.
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

export type SegmentFilterProps<T extends string> = {
  /** The filter's name: the buttons' accessible name. */
  label: string;
  /** The choices, two to six, or the steps of a threshold; the first is usually "Any". */
  options: readonly FilterOption<T>[];
  /** The one chosen. */
  value: T;
  /** Called with the choice. */
  onChange: (next: T) => void;
};

/**
 * Segmented buttons for two to six exclusive choices, or the steps of a threshold (Any, 6, 12, 18). One is always
 * chosen.
 *
 * @summary A filter's exclusive choices as segmented buttons.
 * @import import { SegmentFilter } from 'src/components/FilterControls';
 */
export function SegmentFilter<T extends string>({ label, options, value, onChange }: SegmentFilterProps<T>) {
  return (
    <ToggleButtonGroup exclusive fullWidth aria-label={label} value={value} onChange={(_, next: T | null) => next !== null && onChange(next)}>
      {options.map((option) => (
        <ToggleButton key={option.value} value={option.value} disabled={isEmptyOption(option, option.value === value)} sx={{ flexDirection: 'column' }}>
          {option.label}
          {option.count !== undefined && (
            <Typography variant="caption" component="span" sx={{ color: 'inherit' }}>
              {whole.format(option.count)}
            </Typography>
          )}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

/** A radio list's option: `group` is the heading it sits under, and `disabled` is for one that can't apply. */
export type RadioOption<T extends string = string> = FilterOption<T> & { disabled?: boolean; group?: string };

export type RadioListFilterProps<T extends string> = {
  /** The filter's name: the list's accessible name. */
  label: string;
  /** The choices, in order, those of one `group` together. */
  options: readonly RadioOption<T>[];
  /** The one chosen. */
  value: T;
  /** Called with the choice. */
  onChange: (next: T) => void;
};

/**
 * One choice from a list too long for segmented buttons, scrolling past about eight, under a heading where the options
 * come in groups.
 *
 * @summary A filter's one choice from a long list, as radio buttons.
 * @import import { RadioListFilter } from 'src/components/FilterControls';
 */
export function RadioListFilter<T extends string>({ label, options, value, onChange }: RadioListFilterProps<T>) {
  return (
    <RadioGroup aria-label={label} value={value} onChange={(_, next) => onChange(next as T)} sx={{ flexWrap: 'nowrap', maxHeight: (t) => t.spacing(36), overflowY: 'auto', mx: -1 }}>
      {options.map((option, index) => (
        <Fragment key={option.value}>
          {option.group && option.group !== options[index - 1]?.group && (
            <Typography variant="caption" component="p" color="textSecondary" sx={{ px: 1, pt: index ? 1 : 0 }}>
              {option.group}
            </Typography>
          )}
          <FormControlLabel
            value={option.value}
            control={<Radio />}
            disabled={option.disabled || isEmptyOption(option, option.value === value)}
            label={
              <Stack component="span" direction="row" sx={{ gap: 1 }}>
                <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                  {option.label}
                </Box>
                <Count count={option.count} />
              </Stack>
            }
            sx={{ mx: 0, pr: 1, borderRadius: 1, '& .MuiFormControlLabel-label': { flex: 1, minWidth: 0 }, '&:hover': { bgcolor: 'action.hover' } }}
          />
        </Fragment>
      ))}
    </RadioGroup>
  );
}

/** One yes or no of a `TogglesFilter`. */
export type ToggleOption = {
  /** Identifies the yes or no. */
  id: string;
  /** Its name. */
  label: string;
  /** A shorter name, for the filter's value on the row while more than one is on. Default `label`. */
  short?: string;
  /** Whether it's on. */
  checked: boolean;
  /** Called with whether it's on. */
  onChange: (next: boolean) => void;
  /** Its default, which Clear returns it to. Default `false`. */
  fallback?: boolean;
  /** It can't apply to what's shown. Default `false`. */
  disabled?: boolean;
};

export type TogglesFilterProps = {
  /** The filter's name: the list's accessible name. */
  label: string;
  /** The yeses and nos, each with its own default. */
  options: readonly ToggleOption[];
};

/**
 * Several yeses and nos under one name, as checkboxes. Unlike a checklist's, each is its own setting with its own
 * default, so nothing ticked doesn't mean all.
 *
 * @summary Several yes-or-no settings under one filter.
 * @import import { TogglesFilter } from 'src/components/FilterControls';
 */
export function TogglesFilter({ label, options }: TogglesFilterProps) {
  return (
    <FormGroup role="group" aria-label={label}>
      {options.map((option) => (
        <FormControlLabel key={option.id} disabled={option.disabled} control={<Checkbox checked={option.checked} onChange={(_, next) => option.onChange(next)} />} label={option.label} />
      ))}
    </FormGroup>
  );
}
