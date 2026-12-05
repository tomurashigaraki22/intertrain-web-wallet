---
name: kash-wallet-standards
description: Standards for the Kash wallet (intertrain-web-wallet). Load before reading, writing, reviewing or deleting any code, style, config or doc in this repo.
---

# Kash wallet standards

The rules live in the repo so every agent and every person reads the same text. Read in full before any change:

1. `AGENTS.md`
2. `docs/architecture.md`
3. `docs/standards.md`
4. `docs/design.md` for anything visual

Keep in view while working:

- Work on `staging`. No AI author or co-author lines, ever.
- Mobile first, web2 feel, WorldStreet design system only.
- Components never fetch. Data comes from a feature hook backed by `api/` with mock and live sides.
- Keys stay in `features/vault`. Amounts are `bigint`.
- Comments are rare, short and plain.
- `npm run check` passes before you call anything done.
