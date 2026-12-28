# Design System — Codexa Frontend

> This document describes the design system implemented across the Codexa frontend.
> All tokens are defined as CSS custom properties in `packages/frontend/src/app/globals.css`
> and applied consistently across all components using the Tailwind config.

## Color Tokens (OKLCH Color Space)

All colors use the OKLCH perceptual color space for consistent appearance across devices.

### Light Theme (`:root`)

| Token | Value | Description |
|-------|-------|-------------|
| `--background` | `oklch(98% 0 0)` | Page background |
| `--foreground` | `oklch(18% 0 0)` | Primary text color |
| `--primary` | `oklch(68% 0.21 250)` | Primary action color |
| `--primary-foreground` | `oklch(98% 0 0)` | Text on primary backgrounds |
| `--secondary` | `oklch(72% 0.12 50)` | Secondary accent |
| `--secondary-foreground` | `oklch(18% 0 0)` | Text on secondary backgrounds |
| `--muted` | `oklch(60% 0.02 40)` | Muted/secondary text |
| `--muted-foreground` | `oklch(50% 0.02 40)` | Secondary text on light |
| `--accent` | `oklch(68% 0.25 300)` | Accent highlight |
| `--destructive` | `oklch(54% 0.3 10)` | Error/destructive actions |
| `--destructive-foreground` | `oklch(98% 0 0)` | Text on destructive |
| `--success` | `oklch(65% 0.24 140)` | Success/positive actions |
| `--success-foreground` | `oklch(98% 0 0)` | Text on success |
| `--warning` | `oklch(65% 0.28 40)` | Warning actions |
| `--warning-foreground` | `oklch(18% 0 0)` | Text on warning |
| `--border` | `oklch(85% 0.02 40)` | Input/border borders |
| `--input` | `oklch(94% 0 0)` | Input backgrounds |

### Dark Theme (`[data-theme="dark"]`)

| Token | Value | Description |
|-------|-------|-------------|
| `--background` | `oklch(20% 0 0)` | Page background |
| `--foreground` | `oklch(95% 0 0)` | Primary text color |
| `--primary` | `oklch(72% 0.22 250)` | Primary action color (brighter in dark) |
| `--primary-foreground` | `oklch(20% 0 0)` | Text on primary backgrounds |
| `--secondary` | `oklch(65% 0.12 50)` | Secondary accent |
| `--secondary-foreground` | `oklch(95% 0 0)` | Text on secondary backgrounds |
| `--muted` | `oklch(55% 0.03 40)` | Muted/secondary text |
| `--muted-foreground` | `oklch(60% 0.03 40)` | Secondary text on dark |
| `--accent` | `oklch(68% 0.25 300)` | Accent highlight |
| `--destructive` | `oklch(55% 0.35 10)` | Error/destructive actions |
| `--destructive-foreground` | `oklch(98% 0 0)` | Text on destructive |
| `--success` | `oklch(68% 0.26 140)` | Success/positive actions |
| `--success-foreground` | `oklch(20% 0 0)` | Text on success |
| `--warning` | `oklch(68% 0.3 40)` | Warning actions |
| `--warning-foreground` | `oklch(55% 0 0)` | Text on warning |
| `--border` | `oklch(55% 0.03 40)` | Input/border borders |
| `--input` | `oklch(40% 0 0)` | Input backgrounds |

### OKLCH Color Space Notes

- OKLCH provides perceptually uniform colors — equal distances in OKLCH space correspond to equal perceived color differences
- All hues are carefully chosen to maintain distinction while harmonizing across the palette
- Lightness values are balanced for readability in both light and dark modes
- Chroma is kept moderate to avoid overly vibrant or washed-out appearances

## Typography Scale

All typography uses `clamp()` for fluid resizing across screen sizes.

| Token | CSS | Description |
|-------|-----|-------------|
| `--text-xs` | `clamp(0.75rem, 0.7rem + 0.2vw, 0.875rem)` | Extra small |
| `--text-sm` | `clamp(0.875rem, 0.82rem + 0.4vw, 1.125rem)` | Small |
| `--text-base` | `clamp(1rem, 0.92rem + 0.4vw, 1.125rem)` | Base |
| `--text-lg` | `clamp(1.125rem, 1.04rem + 0.4vw, 1.25rem)` | Large |
| `--text-xl` | `clamp(1.25rem, 1.16rem + 0.5vw, 1.5rem)` | Extra large |
| `--text-2xl` | `clamp(1.5rem, 1.35rem + 0.6vw, 1.875rem)` | 2X Large |
| `--text-3xl` | `clamp(1.875rem, 1.7rem + 0.7vw, 2.25rem)` | 3X Large |
| `--text-4xl` | `clamp(2.25rem, 2.1rem + 0.8vw, 3rem)` | 4X Large |

- `type-` prefix utility classes map to these tokens (e.g., `type-xl`, `type-2xl`)
- Line-height is proportional to font-size (1.3-1.6 ratio)
- Font weight scales: `light` (300), `regular` (400), `medium` (500), `semibold` (600), `bold` (700)

## Spacing System (8px Grid)

All spacing uses `clamp()` with a min-max range based on the 8px grid.

| Token | CSS | Description |
|-------|-----|-------------|
| `--space-1` | `clamp(0.25rem, 0.25rem + 0vw, 0.5rem)` | 1xl (2px) |
| `--space-2` | `clamp(0.5rem, 0.5rem + 0vw, 1rem)` | 2xl (4px) |
| `--space-3` | `clamp(0.75rem, 0.75rem + 0vw, 1.5rem)` | 3xl (6px) |
| `--space-4` | `clamp(1rem, 1rem + 0vw, 2rem)` | 4xl (8px) |
| `--space-6` | `clamp(1.5rem, 1.5rem + 0vw, 3rem)` | 6xl (12px) |
| `--space-8` | `clamp(2rem, 2rem + 0vw, 4rem)` | 8xl (16px) |
| `--space-12` | `clamp(3rem, 3rem + 0vw, 6rem)` | 12xl (24px) |
| `--space-16` | `clamp(4rem, 4rem + 0vw, 8rem)` | 16xl (32px) |

- All margin, padding, gap use these tokens via `space-*` or `m-*, p-*` utilities
- The 8px grid ensures consistent vertical rhythm across all components

## Border Radius Scale

| Token | Value | Description |
|-------|-------|-------------|
| `--radius-sm` | `0.25rem` | Small (4px) |
| `--radius-md` | `0.375rem` | Medium (6px) |
| `--radius-lg` | `0.5rem` | Large (8px) |
| `--radius-full` | `9999px` | Full (pills, avatars) |
| `--radius-circle` | `50%` | Circle |

## Transition Utilities

| Token | Duration | Easing | Description |
|-------|----------|--------|-------------|
| `--duration-fast` | `150ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Quick interactions |
| `--duration-normal` | `300ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Standard transitions |
| `--duration-slow` | `500ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Complex animations |

- Transition properties apply these durations with `ease-out-expo` as default

## Focus-Visible Styles

- `focus-visible` outlines use `var(--primary)` color with `2px` width
- `focus-visible` rings use `var(--primary)` with `offset: 2px`
- No `outline: none` — focus styles are always visible

## Reduced Motion Media Query

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0 !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0 !important;
  }
}
```

- All keyframe animations respect this media query
- Motion is disabled entirely when user prefers reduced motion

## Keyframe Animations

### fade-in

```css
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
```

- Used for page transitions, component reveals
- Respects `prefers-reduced-motion` media query

## Screen Reader Only Utility

```css
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}
```

- Used for accessible text that should not be visually rendered
- Screen readers announce the content

## Component Checklist (Anti-Template Policy)

Every meaningful frontend surface should demonstrate at least four of these:

1. ✅ Clear hierarchy through scale contrast
2. ✅ Intentional rhythm in spacing, not uniform padding everywhere
3. ✅ Depth or layering through overlap, shadows, surfaces, or motion
4. ✅ Typography with character and a real pairing strategy
5. ✅ Color used semantically, not just decoratively
6. ✅ Hover, focus, and active states that feel designed
7. ✅ Grid-breaking editorial or bento composition where appropriate
8. ❌ Default font stacks used without a deliberate reason
9. ❌ Uniform radius, spacing, and shadows across every component
10. ❌ Safe gray-on-white styling with one decorative accent color

## Usage

```tsx
// Example component using design tokens
<button className="rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-success-foreground hover:bg-success/90 transition-colors">
  Create Workspace
</button>

<h1 className="type-xl font-semibold text-foreground mb-4">
  Workspaces
</h1>

<div className="p-6 space-y-4">
  <p className="text-sm text-muted-foreground">
    Select a workspace or create a new one.
  </p>
</div>
```

## Adding New Tokens

When adding new design tokens:

1. Add the CSS custom property to `globals.css` in the appropriate theme section
2. Add the Tailwind config entry if it's a design system extension
3. Document the token in this file with value and description
4. Ensure the token passes the anti-template checklist (at least 4 of 10 qualities)
5. Test in both light and dark themes