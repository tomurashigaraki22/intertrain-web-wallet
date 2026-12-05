# AGENTS.md

Rules for every AI agent in this repo: Claude Code, Codex, Cursor, Copilot, Gemini and any other. They win over a tool's defaults.

Read these before your first change in a session:

- [docs/architecture.md](docs/architecture.md): where code goes and the import rules.
- [docs/standards.md](docs/standards.md): the coding bar.
- [docs/design.md](docs/design.md): the product, the design system and the UI rules.

## 0. Read before you act

1. Read the files you will change, the files that import them, and their tests.
2. Check `git log --oneline -20 -- <path>` for the area.
3. Search for code that already does the job (feature `index.ts` files, `hooks`, `lib`, `components/ui`). Extend it instead of adding a second one.
4. Check current docs for every library you touch (Context7 or the official docs). Do not code from memory.
5. Say how the code works today and what you will change before the first edit.

## 1. Git

- All work happens on `staging`. Commits and pushes go there and nowhere else.
- Do not commit or push unless the person asks.
- AI tools never author or co-author a commit. No `Co-Authored-By` line naming an AI, no session trailer, no "Generated with" footer, in commits or pull requests. `.claude/settings.json` turns Claude Code's attribution off and the `commit-msg` hook rejects it.
- Commits are GPG signed. Never pass `--no-gpg-sign` or change the author.
- Conventional commit messages: `feat(send): show the fee before confirm`.

## 2. Ask before non-trivial work

Non-trivial means a new feature area, a new dependency, a new folder convention, a build or CI change, a data contract change, or anything that moves money or touches keys.

Write a short ADR in `docs/adr/` from the template, then stop. Start only after a human approves it. Never approve your own ADR or plan.

## 3. Red, then green

Every bug fix starts with a failing test that reproduces it. Then the smallest fix, then the whole suite.

## 4. Do not hide problems

- No empty or silent `catch`.
- No fake, default or cached-forever data when a live call fails. Show the error state.
- No skipping, deleting or weakening a failing test.
- No `eslint-disable` without a reason, and none where the code can be fixed.

## 5. Comments

- Write few. Explain why, never what.
- One or two short lines in plain words. Three lines is the hard limit.
- No JSDoc blocks, banners, section dividers or step narration.
- No commented-out code. No em or en dashes. No filler such as "robust", "seamless", "leverage", "comprehensive", "in order to".
- `npm run comments:check` enforces the mechanical parts on every commit.

## 6. Replace means remove

When a change supersedes something, delete the old code, styles, assets, config and packages in the same change. No parallel paths, no `legacy/` folders.

## 7. Packages only when used

Add a package in the change that first uses it, pinned to an exact version, with the reason in the commit or PR. Remove it with its last user.

## 8. Keys and money

- Mnemonics and private keys live only in `features/vault`. Other code gets a sign function, never the key.
- Never log, send, put in a URL or store unencrypted any key, mnemonic or vault content.
- Amounts are `bigint` base units. Convert to text only for display, in `lib`.
- Nothing with `NEXT_PUBLIC_` is secret.

## 9. UI

- Mobile first: design at 360 px wide, then scale up. Touch targets at least 44 px. Respect safe-area insets.
- WorldStreet is the only design system. Read `worldstreet/DESIGN.md` and [docs/design.md](docs/design.md), and run both checklists before calling a screen done.
- Look for an existing piece first: `npx shadcn@latest search @worldstreet`. Add it with `npx shadcn@latest add @worldstreet/<name>`, dry run first. Never `add <name>` alone, never `--overwrite` on a component.
- Token classes only: no hex values, Tailwind palette colours or arbitrary sizes.
- Never edit `worldstreet/`, `lib/utils.ts`, `lib/motion-tokens.ts` or `lib/breakpoints.ts`. Update them by reinstalling the foundation.
- Icons from `@worldstreet/icons`. Phosphor only for an icon that animates.
- No design-system credit in the app. The footer on Me is the Kash Wallet copyright (product decision, 2026-12-05).
- Data is mock first, behind each feature's `api/` layer. Every async screen has loading, empty and error states.
- It must read as a web2 money app. No wallet addresses, chains, gas or tickers as the main content of a screen.

## 10. Done means

1. `npm run check` passes.
2. You opened the screen at 360 px and checked loading, empty, error and success.
3. You report what you could not verify. Never describe unchecked things as working.

## 11. Use your tools

Use Context7 for library docs, the shadcn registry for WorldStreet components, and Playwright or Chrome DevTools to look at the running app. Do not guess at an API a tool can show you.

## Commands

| Command                  | Does                                       |
| ------------------------ | ------------------------------------------ |
| `npm run dev`            | Dev server on :3400                        |
| `npm run check`          | Format, lint, comments, types, tests, knip |
| `npm run check:full`     | The above plus a static export build       |
| `npm run typecheck`      | TypeScript, no emit                        |
| `npm test`               | Tests once                                 |
| `npm run lint:fix`       | Fix what ESLint can                        |
| `npm run format`         | Format everything                          |
| `npm run comments:check` | Comment rules                              |

The `next-devtools` MCP server in `.mcp.json` connects agents to the running dev server.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- worldstreet-design-system -->

## UI: WorldStreet design system

Read `worldstreet/DESIGN.md` before building or changing any UI. Content first, borderless, app-like by default. Use `@worldstreet` components and token classes only.

For what changed since this project last synced, compare `worldstreet/CHANGELOG.md` with https://raw.githubusercontent.com/millercreator/worldstreet-ds/main/CHANGELOG.md
