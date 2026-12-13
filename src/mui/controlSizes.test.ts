import { createElement as h, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Autocomplete, Button, ButtonGroup, Checkbox, Chip, Fab, FilledInput, FormControl, IconButton, Input,
  InputBase, InputLabel, MenuItem, NativeSelect, OutlinedInput, Pagination, Radio, Rating, Select, Slider,
  Switch, TextField, ToggleButton, ToggleButtonGroup,
} from '@mui/material';
import { ThemeProvider, useTheme } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { AppProviders } from 'src/AppProviders';
import { MarkerChip } from 'src/components/MarkerChip';
import { MuiProvider } from './MuiProvider';
import { createSchemeTheme } from './theme';

// The `small-size` departure, checked by rendering each control (`npm run check:theme`, run before every Storybook
// build). Test the rendered result, not a duplicate of the departure's options. This catches lost defaults,
// provider overrides, broken FormControl inheritance and wrappers that reintroduce a medium fallback.
// Keep size omitted: callers must not need a local prop to get the approved default.
const controls: { name: string; control: ReactElement; classes: string[] }[] = [
  { name: 'Button', control: h(Button, null, 'Save'), classes: ['MuiButton-sizeSmall'] },
  { name: 'ButtonGroup', control: h(ButtonGroup, null, h(Button, null, 'Save')), classes: ['MuiButtonGroup-root', 'MuiButton-sizeSmall'] },
  { name: 'IconButton', control: h(IconButton, { 'aria-label': 'Close' }, '×'), classes: ['MuiIconButton-sizeSmall'] },
  { name: 'Fab', control: h(Fab, { 'aria-label': 'Add' }, '+'), classes: ['MuiFab-sizeSmall'] },
  { name: 'Chip', control: h(Chip, { label: 'Active' }), classes: ['MuiChip-sizeSmall'] },
  { name: 'Checkbox', control: h(Checkbox), classes: ['MuiCheckbox-sizeSmall'] },
  { name: 'Radio', control: h(Radio), classes: ['MuiRadio-sizeSmall'] },
  { name: 'Switch', control: h(Switch), classes: ['MuiSwitch-sizeSmall'] },
  { name: 'Slider', control: h(Slider, { 'aria-label': 'Value' }), classes: ['MuiSlider-sizeSmall'] },
  { name: 'Rating', control: h(Rating, { name: 'rating' }), classes: ['MuiRating-sizeSmall'] },
  { name: 'Pagination', control: h(Pagination, { count: 3 }), classes: ['MuiPaginationItem-sizeSmall'] },
  { name: 'ToggleButton', control: h(ToggleButton, { value: 'one' }, 'One'), classes: ['MuiToggleButton-sizeSmall'] },
  { name: 'ToggleButtonGroup', control: h(ToggleButtonGroup, null, h(ToggleButton, { value: 'one' }, 'One')), classes: ['MuiToggleButtonGroup-root', 'MuiToggleButton-sizeSmall'] },
  { name: 'TextField', control: h(TextField, { label: 'Name' }), classes: ['MuiInputBase-sizeSmall', 'MuiInputLabel-sizeSmall'] },
  { name: 'Select', control: h(Select, { defaultValue: 'one' }, h(MenuItem, { value: 'one' }, 'One')), classes: ['MuiInputBase-sizeSmall'] },
  {
    name: 'Autocomplete',
    control: h(Autocomplete, { options: ['One'], renderInput: (params) => h(TextField, { ...params, label: 'Find' }) }),
    classes: ['MuiInputBase-sizeSmall', 'MuiInputLabel-sizeSmall'],
  },
  ...([
    ['Input', h(Input)], ['InputBase', h(InputBase)], ['FilledInput', h(FilledInput)],
    ['OutlinedInput', h(OutlinedInput)], ['NativeSelect', h(NativeSelect)],
  ] as const).map(([name, input]) => ({
    name: `FormControl + ${name}`,
    control: h(FormControl, null, h(InputLabel, null, 'Name'), input),
    classes: ['MuiInputBase-sizeSmall', 'MuiInputLabel-sizeSmall'],
  })),
  {
    name: 'MarkerChip',
    control: h(MarkerChip, { icon: 'lightbulb', label: 'Savings', 'aria-label': 'Open savings', onClick: () => {} }),
    classes: ['MuiChip-sizeSmall'],
  },
];

const providers: { name: string; Provider: ComponentType<{ children: ReactNode }> }[] = [
  { name: 'app provider', Provider: ({ children }: { children: ReactNode }) => h(AppProviders, { children }) },
  { name: 'shared provider', Provider: MuiProvider },
  ...(['light', 'dark'] as const).map((scheme) => {
    const theme = createSchemeTheme(scheme);
    return { name: `${scheme} scheme`, Provider: ({ children }: { children: ReactNode }) => h(ThemeProvider, { theme, children }) };
  }),
];

describe.each(providers)('$name control sizes', ({ Provider }) => {
  it('keeps group defaults small as well as their child controls', () => {
    function GroupDefaults() {
      const { components } = useTheme();
      return h('output', {
        'data-buttons': components?.MuiButtonGroup?.defaultProps?.size,
        'data-toggles': components?.MuiToggleButtonGroup?.defaultProps?.size,
      });
    }
    const markup = renderToStaticMarkup(h(Provider, { children: h(GroupDefaults) }));
    expect(markup).toContain('data-buttons="small"');
    expect(markup).toContain('data-toggles="small"');
  });

  it.each(controls)('$name is small when size is omitted', ({ control, classes }) => {
    const markup = renderToStaticMarkup(h(Provider, { children: control }));
    // Restrict checks to class attributes, not Emotion's emitted CSS for variants that aren't in use.
    const renderedClasses = [...markup.matchAll(/class="([^"]*)"/g)].map((match) => match[1]).join(' ').split(/\s+/);
    for (const className of classes) expect(renderedClasses).toContain(className);
    expect(renderedClasses.filter((className) => /-size(Medium|Large)$/.test(className))).toEqual([]);
  });

  it('still honors an explicit size on an individual control and its field label', () => {
    const markup = renderToStaticMarkup(h(Provider, { children: h('div', null,
      h(Button, { size: 'medium' }, 'One-off'),
      h(TextField, { size: 'medium', label: 'One-off' }),
    ) }));
    expect(markup).toContain('MuiButton-sizeMedium');
    expect(markup).not.toContain('MuiInputBase-sizeSmall');
    expect(markup).not.toContain('MuiInputLabel-sizeSmall');
  });
});
