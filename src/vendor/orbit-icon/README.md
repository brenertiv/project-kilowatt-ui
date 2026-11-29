# Orbit Icon

The renderer behind `AgentIcon` (`src/components/AgentIcon`): an animated avatar drawn on a Canvas 2D, with a thin React wrapper. Enertiv built it, in Orbit Studio, so it carries no third-party licence. It has no dependency beyond React and no CSS.

Use `AgentIcon`, not this folder. `AgentIcon` gives it the theme's colors and the resolved color scheme.

## Behavior

- `state` is `idle` or `thinking`. Changing it blends the motion, so the avatar follows the chat without a jump. Both states loop without a seam.
- The canvas is transparent, decorative (`aria-hidden`) and ignores pointer events. `size` is in CSS pixels, 32 by default.
- Reduced motion shows a still frame of the current state. Animation stops while the icon is offscreen or the tab is hidden.

## Files

- `OrbitIcon.jsx`, `OrbitIcon.d.ts`: the React component and its types.
- `orbitIcon.js`: the renderer (`createOrbitIcon`, `iconFrame`).
- `orbit-icon-config.js`: the design, without its colors.

## Changed from the export

- The config has no colors. The export's five tones are the theme's `chart.sequential`, so `AgentIcon` reads them from the palette for each scheme rather than keeping a copy as hex.
