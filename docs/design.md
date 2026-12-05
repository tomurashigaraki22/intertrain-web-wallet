# Design

## The product

Kash wallet (Intertrain) is a mobile-first money app that must feel like Opay, Kuda, Moniepoint or Onboard, not like a crypto wallet.

- **Kash**: the main balance, a crypto token. Users add money (naira on-ramp), cash out, send to other users, send abroad, and send out to a crypto wallet where the recipient gets the token they prefer.
- **Spendable Kash**: a separate balance for daily spending: bank transfers, airtime, data, electricity and other bills. Users move money between Kash and Spendable Kash.
- **Kash Card**: virtual and physical cards issued by Kash Wallet. The Freedom Network logo sits at the bottom right of the card face, where Visa or Verve would be.
- Also: P2P market, usernames, receive by QR, activity history.

## Navigation

Bottom tabs: **Home · Pay · Send · Cards · Me**. Send is the raised centre action. P2P and Activity open from Home. Me holds everything Settings had, plus profile, security and support.

## Design system

WorldStreet ([worldstreet-ds](https://github.com/millercreator/worldstreet-ds)) is the only design system. Read `worldstreet/DESIGN.md` once it is installed. It wins over habit and over stock shadcn examples.

- Components come from `@worldstreet/<name>`. Search first: `npx shadcn@latest search @worldstreet`. Never `shadcn add <name>` alone.
- Token classes only. No hex values, palette colours or arbitrary sizes.
- Content first. No boxes or borders that only group content; spacing does the grouping.
- Never edit `worldstreet/` or the installed `lib` files (`utils`, `motion-tokens`, `breakpoints`). Update them by reinstalling.
- Keep a visible credit link to https://worldstreet-ds.vercel.app.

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

## Before a screen is done

1. Checked at 360 px and 412 px wide, and on a desktop width.
2. One gold action at most. Nothing else competes with it.
3. No borders or boxes that only group content.
4. Loading, empty, error and success states exist and look intentional.
5. Amounts are aligned, signed where they change, with fee and total shown before any confirm.
6. Touch targets at least 44 px. Labels on every control. Focus is visible.
7. Copy is plain and web2: no "swap", "bridge", "gas", "on-ramp" or wallet addresses as main content.
8. Works in light and dark.
