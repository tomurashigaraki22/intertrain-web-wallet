# Architecture

Next.js 16, React 19, JavaScript, static export (`output: "export"`) served by nginx. Everything runs in the browser. There is no server code: no route handlers, Server Functions or server-only modules.

## Layout

There is no `src/` folder. Everything sits at the repo root.

```
app/                 routes only; each page renders a feature screen
components/
  layout/            app shell, top bar, bottom tabs, mock badge
  ui/                primitives that know nothing about features
features/<name>/     everything one product area needs
api/                 the one HTTP client, the chain SDK wrapper, mock helpers, query client
hooks/               hooks shared by two or more features
lib/                 pure helpers: amounts, dates, formatting
config/              env and constants
vendor/              Intertrain SDK and wallet core, not edited here
contracts/ server/   outside the frontend
out/                 committed build output, left as it is
```

A feature holds only what it needs:

```
features/send/
  components/          send-form.jsx, send-form.test.jsx
  hooks/               use-send.js
  api/
    index.js           picks mock or live; the only importer of ./mock
    live.js            real calls, parsed with the schema and mapped
    mock.js            same functions, returns fixtures
    fixtures.js        realistic data, bigint amounts
    schema.js          zod: the shape both sides return
  queries.js           TanStack Query options, keys start with the feature name
  lib/                 pure rules with tests
  index.js             what other layers may use
```

## Import rules

Imports point down. `npm run lint` fails on anything else.

| Layer     | May import                                                    |
| --------- | ------------------------------------------------------------- |
| app       | layout, features (index.js only), ui, hooks, api, lib, config |
| layout    | ui, hooks, lib, config, features (index.js only)              |
| a feature | itself, ui, hooks, api, lib, config                           |
| ui        | ui, hooks, lib                                                |
| hooks     | hooks, api, lib, config                                       |
| api       | lib, config; `api/chain.js` alone imports the SDK             |
| lib       | lib, config                                                   |
| config    | config                                                        |

Features never import each other. The route composes them.

## Data: mock now, live later

1. `config/env.js` reads `NEXT_PUBLIC_DATA_SOURCE` (`mock` by default) and `NEXT_PUBLIC_MOCK_SCENARIO` once.
2. Each feature's `api/index.js` exports the mock or the live module. Both export the same functions and return the same shape.
3. `schema.js` is the contract. Live responses are parsed with it. A test parses every fixture with it, so a drifting mock fails.
4. `api/mock.js` adds a short delay and honours the scenario: `ok`, `empty`, `error`, `slow`. That is how loading, empty and error states get checked.
5. Hooks wrap queries. Components call hooks and never know which source is active.
6. A badge shows on screen whenever data is mock.
7. Going live for a feature means writing `live.js` against the same schema. Nothing above it changes.

## Keys

`features/vault` creates, imports, unlocks and locks the wallet. It is the only place a mnemonic or private key exists. Other features get a sign function from its `index.js`.

## Legacy screens

The old `app/wallet/*.jsx` screens predate these rules. They are listed in `LEGACY` in `eslint.config.mjs` and in `.prettierignore`. Each file leaves both lists when its screen is rebuilt, and the old file is deleted in the same change.

`app/wallet/wallet.css` holds the old styles. Its global resets are not in a CSS layer, so they beat WorldStreet's classes on any page that loads them. A new screen never shares a route with it; it is deleted when the first `/wallet` screen is rebuilt.
