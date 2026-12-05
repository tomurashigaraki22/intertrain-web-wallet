# Gold accent (saved 2026-12-05)

The gold 10% accent, saved before the pastel yellow change. `main` at `f93838e` still ships it.

## Design system tokens (WorldStreet, used unchanged)

| Token                    | Light              | Dark                          |
| ------------------------ | ------------------ | ----------------------------- |
| `--ws-brand-solid`       | gold-500 `#EAB308` | gold-500 `#EAB308`            |
| `--ws-brand-solid-hover` | gold-400 `#F5C33C` | gold-400 `#F5C33C`            |
| `--ws-brand-text`        | gold-800 `#765100` | gold-400 `#F5C33C`            |
| `--ws-brand-border`      | gold-700 `#9B6E00` | gold-800 `#765100`            |
| `--ws-brand-bg-subtle`   | gold-50 `#FFFAEB`  | `#262E35` (charcoal override) |

## Hard-coded golds

- `app/kash-theme.css`: hero glow `rgb(234 179 8 / 0.2)` light, `/ 0.18` dark.
- `features/onboarding/components/art-parts.tsx`: gold gradient `#FDE68A` → `#EAB308` → `#B8890F`;
  gold edge `#8A6508` → `#C9970C` → `#7A5806`.
- `features/onboarding/components/step-art.tsx`: Kash mark `#FFC42E`, coin text `#FDE68A`,
  orbit and bolt `#EAB308`, token chip `#FDF3D0` with `#7A5806` text.
- `components/patterns/receipt-file.ts`: `gold #FFC42E`, `tokenBg #FDF3D0`, `tokenText #7A5806`.
- `features/activity/components/statement.ts`: `gold #FFC42E`.
- `app/icon.svg` and `public/icons/*.png`: Kash mark `#ffc42e` on `#0c0c0f`.
