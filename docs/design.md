# Design

## The product

Kash Wallet (formerly Intertrain) is a mobile-first money app that must feel like Opay, Kuda, Moniepoint or Onboard, not like a crypto wallet.

- **Kash ESP**: the main balance, held as Kash. Espees (ESP) is supported for topping up and paying; it is not a separate balance. Kash is shown as a quantity, never with a dollar sign; its value shows underneath in a local currency (naira by default). Users add money (naira on-ramp), cash out, send to other users, send abroad, and send out to a crypto wallet where the recipient gets the token they prefer.
- **Spend**: a separate balance in local money for daily spending: bank transfers, airtime, data, electricity and other bills. Users move money between Kash and Spend.
- **Bank**: Phoenix Microfinance Bank (phoenixmfb.ng) is the only bank Kash pays out to, for transfers and P2P.
- **Kash Card**: virtual and physical cards issued by Kash Wallet. A gold Kash mark and a KASH CARD wordmark sit at the bottom right of the card face; there is no third-party network logo.
- Also: P2P market, usernames, receive by QR, activity history.

## Navigation

Bottom tabs: **Home · Pay · Send · Cards · Me**. Send is the raised centre action. P2P and Activity open from Home. Me holds everything Settings had, plus profile, security and support.

## Design system

WorldStreet ([worldstreet-ds](https://github.com/millercreator/worldstreet-ds)) is the only design system. Read `worldstreet/DESIGN.md` once it is installed. It wins over habit and over stock shadcn examples.

- Components come from `@worldstreet/<name>`. Search first: `npx shadcn@latest search @worldstreet`. Never `shadcn add <name>` alone.
- Token classes only. No hex values, palette colours or arbitrary sizes.
- Content first. No boxes or borders that only group content; spacing does the grouping.
- Never edit `worldstreet/` or the installed `lib` files (`utils`, `motion-tokens`, `breakpoints`). Update them by reinstalling.
- No design-system credit in the app. The footer on Me is the Kash Wallet copyright (product decision, 2026-12-05).
- For a moment WorldStreet has no piece for (a reveal, a hold-to-confirm, a number roll), look at [Kokonut UI](https://kokonutui.com) and [Vengeance UI](https://www.vengenceui.com) next. Add by URL with a dry run first (`npx shadcn@latest add https://kokonutui.com/r/<name>.json --dry-run`). They land in `components/kokonutui/` or `components/vengeance/`, stay as shipped, and get our tokens through `className` where they are used.

## Colour

- The theme follows the device (light or dark) until the person picks one under Me: Light, Dark or System. Check every screen in both.
- 60 / 30 / 10: canvas 60%, surfaces and text 30%, gold accent at most 10%.
- Colours come only from the WorldStreet tokens for the crypto platform. Its gold marks the one primary action on a screen and carries dark text.
- Success, error, warning and info colours sit outside the accent budget and only mean what they say.

## Type

Geist for interface text, Manrope for large display numbers and headings where the system allows. Amounts use tabular figures. Kobo and decimals sit smaller than the whole number.

## Icons

`@worldstreet/icons`, imported by name. Duotone by default, `data-filled` for the selected tab or an on state. Size every icon with `size-icon-*` or `size-glyph-*`. Phosphor Icons only where an icon has to animate. Lottie for the few animated illustrations (success, loading, empty states).

## Motion

Framer Motion (`motion/react`). Short and purposeful: 150 to 300 ms, the system easing `cubic-bezier(.22,1,.36,1)`, press scale 0.97. SVG line drawing (`pathLength`) for the logo reveal and small illustrations. Everything respects `prefers-reduced-motion`. No motion on numbers that update often or on keyboard actions.

## Logo

Keep the current logo until the new one is approved.

## Buttons and badges

The WorldStreet Figma branch (Buttons & Badges, Finance) is ahead of the published registry. `components/ui/button.tsx` and `components/ui/badge.tsx` follow the Figma; diff against the registry before reinstalling either.

- One gold primary per area. A full-width call to action at the bottom of a flow is `size="xl"` (56 px); forms and sheets use `lg`.
- Give an action an icon when it helps recognition: `iconStart` for what it does (key, eye, face), `iconEnd` for where it goes (arrow). Icon-only buttons are round and need `aria-label`.
- Waiting on a person's device (passkey) uses `isLoading`. An action whose result people need to see (saving, moving money) uses `StatefulButton`: Processing, then Done or Try again.
- Quick actions over the balance card use `GlassAction`. Glass is never the default button.
- Status uses `Badge status="…"` from `lib/transaction-states.ts`; screens never choose a status colour. Changes in value use `movement="gain" | "loss"` with the sign in the label.

## Screen height and tablets

- Never `vh` for screen height. Mobile browsers count the hidden toolbar in it, so bottom content ends up behind Safari's bar.
- Full-screen screens use `min-h-dvh`: it follows the toolbar as it shows and hides, so a pinned button stays visible. Sheets cap at `dvh` too.
- Use `svh` for decoration that must not jump while scrolling (a hero sized to the screen). Leave `lvh` alone.
- Overlays (splash, intro, sheets) use `fixed inset-0`, not a height.
- Android shrinks the page for the keyboard (`interactiveWidget: "resizes-content"` in `app/layout.tsx`); iOS lifts the focused field itself. Pinned footers are `sticky`, never `fixed`, so they ride above the keyboard.
- Respect `env(safe-area-inset-*)` at the top and bottom of every full-screen layout.
- Tablets get the phone design, not a desktop one. Full-screen flows sit in a `max-w-phone` column (30 rem). Tabbed screens use the shell's rail from `md` with the same phone-width content.

## Before a screen is done

1. Checked at 360 px and 412 px wide, and on a desktop width.
2. One gold action at most. Nothing else competes with it.
3. No borders or boxes that only group content.
4. Loading, empty, error and success states exist and look intentional.
5. Amounts are aligned, signed where they change, with fee and total shown before any confirm.
6. Touch targets at least 44 px. Labels on every control. Focus is visible.
7. Copy is plain and web2: no "swap", "bridge", "gas", "on-ramp" or wallet addresses as main content.
8. Works in light and dark.

## Design review

Run this on every screen before it ships. Each line is a principle turned into something you can check.

**Hierarchy.** One focal point per screen: the amount, the card, or the one decision. Headings step down by size and weight (`type-heading-1` for a flow title, `type-heading-3` for a sheet, `type-label` for a group). Muted text is for support, never for the thing the person came to do.

**Consistency.** Grouped lists use `ListGroup` or the same recipe: `rounded-dialog`, `bg-surface-default`, `p-1.5`, rows `rounded-card px-2.5 py-3`. Group labels are `type-label text-fg-muted`. Flow screens use `FlowScreen`; money flows end in `PaymentFlow`. A pattern used twice becomes a component.

**Spacing and proximity.** 4 px grid. Inside a row: 12 px between icon and text. Between related rows: none, they share a container. Between groups: 28 px. Page gutter: `px-gutter` on tabs, `px-6` in flows. Padding is symmetric unless content demands otherwise.

**Alignment.** Text and icons share one left edge per container. Amounts right-align with `tabular-nums`. Badges sit on the line they describe, never floating.

**Contrast and colour.** 60/30/10: canvas, greenback surfaces, gold. Gold is the one primary action or the selected state, never decoration. Body text meets WCAG 4.5:1, large text 3:1, in light and dark. Meaning is never colour alone: errors have words, statuses have labels, selections have a check.

**Simplicity and progressive disclosure.** One task per screen in a flow. Advanced options (filters, custom dates, limits) live in a sheet. No duplicated entry points on the same screen. Copy fits on one line at 390 px; if it truncates with "…", rewrite it.

**Feedback.** Every press scales, every async action shows a spinner or skeleton, every result has a success or error state with words. Money uses `StatefulButton` or the receipt. Numbers that change roll.

**Error prevention and user control.** Validate inline, before submit. Amounts check balance and limits as they are typed. Destructive actions use `HoldButton` and approval. Crypto that leaves the wallet uses `SlideToConfirm`. Every screen has a way back; Back from review keeps what was typed.

**Closure.** Every flow ends on a screen that says what happened, what it cost, and what to do next (Done, Share, View in Activity).

**Familiarity.** Follow money-app conventions: keypad for amounts and PINs, bottom sheets for choices, tabs at the bottom, back at top left. Novelty belongs in brand moments (splash, receipt, card), not in navigation.

**Accessibility.** Touch targets at least 44 px. Every icon-only button has `aria-label`. Focus is visible, never auto-focused into a keypad. Live regions announce errors and status. Reduced motion keeps the result and drops the travel. Sheets prevent auto-focus on open.
