import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { panelId, tabId, TabStrip, type TabStripTab } from 'src/components/TabStrip';

const tabs: TabStripTab[] = [
  { id: 'total', label: 'Total' },
  { id: 'by-property', label: 'By Property' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'intensity', label: 'Site EUI' },
  { id: 'demand', label: 'Peak Demand' },
];

/**
 * Kilowatt's `TabStrip`: a page's tabs on one row as MUI's `Tabs` with their line, the ones that don't fit folding into a
 * "+N" menu.
 */
const meta = {
  title: 'Navigation/Tab strip',
  component: TabStrip,
  tags: ['!autodocs'],
  // The MUI components this page documents; docs.test.ts checks its MUI departures section against them.
  parameters: { muiComponents: ['Tabs', 'Tab', 'Button', 'Menu', 'MenuItem'] },
  args: { label: 'Usage Views', tabs, current: 'total', onChoose: fn() },
  render: function Render(args) {
    const [current, setCurrent] = useState<string>(args.current);
    return (
      <TabStrip
        {...args}
        current={current}
        onChoose={(next) => {
          setCurrent(next);
          args.onChoose(next);
        }}
      />
    );
  },
} satisfies Meta<typeof TabStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every tab fits: MUI's tabs with their line, and no button. */
export const Fits: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.queryByRole('button')).toBeNull();
    await userEvent.click(canvas.getByRole('tab', { name: 'Comparison' }));
    await expect(args.onChoose).toHaveBeenCalledWith('comparison');
    await expect(canvas.getByRole('tab', { name: 'Comparison' })).toHaveAttribute('aria-selected', 'true');
  },
};

/** Tabs that don't fit fold into "+N"; choosing one from its menu brings it onto the strip, since the open tab is never folded. */
export const Folded: Story = {
  decorators: [
    (Story) => (
      <Box sx={{ width: 300 }}>
        <Story />
      </Box>
    ),
  ],
  play: async ({ canvas, userEvent }) => {
    const more = await waitFor(() => canvas.getByRole('button', { name: /More Tabs$/ }));
    await expect(canvas.queryByRole('tab', { name: 'Peak Demand' })).toBeNull();
    await userEvent.click(more);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Peak Demand' }));
    await waitFor(() => expect(canvas.getByRole('tab', { name: 'Peak Demand' })).toHaveAttribute('aria-selected', 'true'));
  },
};

/** Tabs of one page's views share a panel: `idPrefix` ties each tab to it, with `tabId` and `panelId` on the panel. */
export const WithAPanel: Story = {
  name: 'With a panel',
  render: function Render(args) {
    const [current, setCurrent] = useState('total');
    return (
      <>
        <TabStrip {...args} idPrefix="usage" current={current} onChoose={setCurrent} />
        <Box role="tabpanel" id={panelId('usage')} aria-labelledby={tabId('usage', current)} sx={{ pt: 2 }}>
          <Typography>{tabs.find(({ id }) => id === current)?.label}</Typography>
        </Box>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'By Property' }));
    await expect(canvas.getByRole('tabpanel', { name: 'By Property' })).toBeVisible();
  },
};
