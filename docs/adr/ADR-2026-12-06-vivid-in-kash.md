# ADR-2026-12-06: Vivid in Kash Wallet

- **Status:** Accepted, option A
- **Approved by:** Tomiwa Raphae, 2026-12-06 ("OPTION A")

## Context

The owner wants Vivid, WorldStreet's assistant, in Kash Wallet with its own knowledge base. On the crypto dashboard, Vivid is the main app's Vivid reached through a server proxy: the dashboard is a Clerk satellite, forwards the user's Clerk token, and sends `surface: "crypto"` so the main app loads the dashboard's knowledge from `GET /api/vivid/knowledge`.

Kash is different:

- Kash users unlock a wallet on their phone. They have no WorldStreet (Clerk) sign-in, so the main app can't tell who they are.
- The app is a static export with no server routes. Any proxy lives in the Kash backend.

Already done: the Kash knowledge base is written and served at `GET /v1/kash/vivid/knowledge` (public, it only describes the product).

## Options

### A. The main app's Vivid, with a "kash" surface

- The main app adds `surface: "kash"`, loading knowledge from the Kash backend the same way it loads the crypto guide.
- It also accepts a service-to-service call from the Kash backend, signed with a shared secret, that names a Kash user by wallet address.
- Conversations live in the main app's database under that Kash id.
- **Cost:** changes in the main WorldStreet repo, which another team owns, plus a new trust link between two servers.
- **Gives:** the same Vivid and the same voice everywhere.

### B. The Kash backend runs its own Vivid chat

- The Kash backend talks to the AI model directly, with the Kash knowledge base as Vivid's instructions.
- Conversations are stored in Kash's Mongo, keyed to the signed-in wallet.
- **Cost:** a model API key on the server (the owner adds it by hand), one SDK package pinned in the backend, and a chat page plus a floating Vivid globe in the app.
- **Gives:** it ships without waiting on the main app. It's text only at first, with no voice.

## Decision

Pending the owner. Recommended: **B now**, and move to A when the main app can take Kash users.

## Consequences

- A "Vivid" entry on Me and a floating globe, as on the crypto dashboard, ported from the same globe maths.
- Vivid can explain and guide, but it can't move money.
- New backend package and secret (B). Changes in another repo (A).

## In plain English

Kash users don't sign in to WorldStreet, so the main Vivid can't recognise them. We either teach the main app to accept Kash users (slower, needs the other team), or give Kash its own Vivid that uses the same knowledge style (faster). Either way it knows only Kash, from the guide we just wrote.
