# Greenback palette (saved 2026-12-05)

The green Kash palette, saved before the charcoal trial on the `theme/charcoal` branch.
The `staging` branch at commit `4395d70` still ships it unchanged. To bring it back on any
branch, copy these values over the same places.

## Theme tokens: `app/kash-theme.css`

```css
/* Kash colour layer over WorldStreet: only the 30% (surfaces, text, the hero) is greenback green. The canvas (60%) and gold (10%) are WorldStreet's own. */

:root,
.light {
  --ws-bg-canvas: #ffffff;
  --ws-bg-subtle: #fafafc;
  --ws-surface-default: #e2ebe4;
  --ws-surface-hover: #d5e2d8;
  --ws-surface-strong: #c5d6ca;
  --ws-surface-elevated: #ffffff;
  --ws-text-primary: #0f1a15;
  --ws-text-secondary: #35463d;
  --ws-text-muted: #5b6d63;
  --ws-focus-ring: #11392c;

  --kash-hero: #11392c;
  --kash-hero-deep: #0a261d;
  --kash-hero-fg: #f4faf6;
  --kash-hero-muted: #a6c4b6;
  --kash-hero-tile: rgb(255 255 255 / 0.1);
  --kash-hero-glow: rgb(234 179 8 / 0.2);
  --kash-glass: rgb(255 255 255 / 0.92);
  --kash-glass-edge: rgb(255 255 255 / 0.8);
  --kash-glass-ring: rgb(15 26 21 / 0.08);
}

.dark {
  --ws-bg-canvas: #0c0c0f;
  --ws-bg-subtle: #19191d;
  --ws-surface-default: #102019;
  --ws-surface-hover: #172b22;
  --ws-surface-strong: #20372c;
  --ws-surface-elevated: #172b22;
  --ws-text-primary: #f1f7f3;
  --ws-text-secondary: #d3e1d8;
  --ws-text-muted: #94ab9f;
  --ws-focus-ring: #a6c4b6;

  --kash-hero: #144232;
  --kash-hero-deep: #0b2a20;
  --kash-hero-fg: #f4faf6;
  --kash-hero-muted: #a6c4b6;
  --kash-hero-tile: rgb(255 255 255 / 0.09);
  --kash-hero-glow: rgb(234 179 8 / 0.18);
  --kash-glass: rgb(16 32 25 / 0.92);
  --kash-glass-edge: rgb(255 255 255 / 0.08);
  --kash-glass-ring: rgb(255 255 255 / 0.12);
}
```

## Intro background and waves: `app/kash-theme.css`

```css
@utility onboarding-surface {
  background-color: #0c0c0f;
  background-image:
    radial-gradient(110% 60% at 90% -5%, rgb(20 66 50 / 0.95), transparent 60%),
    radial-gradient(80% 50% at -10% 105%, rgb(17 57 44 / 0.9), transparent 65%),
    radial-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1.5px);
  background-size:
    auto,
    auto,
    22px 22px;
  background-repeat: no-repeat, no-repeat, repeat;
}

.ocean {
  height: 55dvh;
  --kash-wave-1: rgb(13 42 32 / 0.55);
  --kash-wave-2: rgb(17 57 44 / 0.6);
  --kash-wave-3: rgb(20 66 50 / 0.7);
  --kash-wave-4: rgb(11 42 32 / 0.9);
}
```

Dark-mode subtle backgrounds came from WorldStreet unchanged: `warning-bg-subtle` is amber-950,
`brand-bg-subtle` is gold-950.

## Illustration inks: `features/onboarding/components/art-parts.tsx`

```tsx
export function ArtDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FDE68A" />
        <stop offset="0.5" stopColor="#EAB308" />
        <stop offset="1" stopColor="#B8890F" />
      </linearGradient>
      <linearGradient id={`${id}-gold-edge`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8A6508" />
        <stop offset="0.45" stopColor="#C9970C" />
        <stop offset="1" stopColor="#7A5806" />
      </linearGradient>
      <linearGradient id={`${id}-ink`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#1F5A45" />
        <stop offset="1" stopColor="#0B2A20" />
      </linearGradient>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F7FAF8" />
        <stop offset="1" stopColor="#DFE9E2" />
      </linearGradient>
      <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
        <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="8" />
      </filter>
    </defs>
```

Also in `step-art.tsx`: `#0F1A15` phone body and text, `#A6C4B6` muted text, `#CFDDD3` bars,
`#F4FAF6` light text, `#0B2A20` coin ink.

## Receipt image and PDF: `components/patterns/receipt-file.ts`

```ts
const INK = {
  page: "#eef3ef",
  card: "#ffffff",
  heroTop: "#144232",
  heroBottom: "#0a261d",
  heroText: "#f4faf6",
  heroMuted: "#a6c4b6",
  gold: "#ffc42e",
  text: "#0f1a15",
  muted: "#5b6d63",
  line: "#d5e2d8",
  tokenBg: "#fdf3d0",
  tokenText: "#7a5806",
} as const;
```

## Statement PDF: `features/activity/components/statement.ts`

```ts
const INK = {
  page: "#ffffff",
  hero: "#11392c",
  heroMuted: "#a6c4b6",
  heroText: "#f4faf6",
  gold: "#ffc42e",
  text: "#0f1a15",
  muted: "#5b6d63",
  line: "#d5e2d8",
  band: "#f2f6f3",
  gain: "#15803d",
  pending: "#b45309",
  failed: "#b91c1c",
} as const;
```
