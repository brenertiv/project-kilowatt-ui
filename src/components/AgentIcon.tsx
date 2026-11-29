import Box from '@mui/material/Box';
import { rgbToHex } from '@mui/material/styles';
import { createSchemeTheme } from '../mui/theme';
import type { ColorScheme } from '../mui/departures';
import { useResolvedScheme } from '../mui/useResolvedScheme';
// The explicit extension matters: on a case-insensitive filesystem a bare `OrbitIcon` resolves to the renderer, `orbitIcon.js`.
import { OrbitIcon, type OrbitIconConfig } from '../vendor/orbit-icon/OrbitIcon.jsx';
import design from '../vendor/orbit-icon/orbit-icon-config';

const sequential = (scheme: ColorScheme) => createSchemeTheme(scheme).palette.chart.sequential.map((color) => rgbToHex(color));

/** Built once: the design, with the theme's sequential steps as its tones. */
const icon: OrbitIconConfig = { ...design, color: { light: sequential('light'), dark: sequential('dark') } };

export type AgentIconProps = {
  /** The icon's width and height in CSS pixels. Default `32`. */
  size?: number;
  /** What the agent is doing: `'idle'` while it waits, `'thinking'` while it works. The change blends. Default `'idle'`. */
  state?: 'idle' | 'thinking';
};

/**
 * The agent's mark: dots drifting along three rings, in the theme's `chart.sequential` steps for the resolved color
 * scheme. Thinking spins the rings. Under `prefers-reduced-motion` it is a still frame, and it stops while it's
 * offscreen or the tab is hidden. Decorative: it is `aria-hidden`, so the text beside it says whose note it is.
 *
 * @summary The agent's animated mark, idle or thinking.
 * @import import { AgentIcon } from 'src/components/AgentIcon';
 */
export function AgentIcon({ size = 32, state = 'idle' }: AgentIconProps) {
  const scheme = useResolvedScheme();
  // The scheme isn't known on the first paint; the mark's space is kept until it is.
  if (!scheme) return <Box sx={{ width: size, height: size, flexShrink: 0 }} />;
  return <OrbitIcon config={icon} state={state} theme={scheme} size={size} style={{ flexShrink: 0 }} />;
}
