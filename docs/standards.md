# Standards

## Principles

- KISS. No abstraction without two real callers.
- YAGNI. Build what the screen needs now.
- DRY applies to knowledge, not to code that only looks alike.
- One job per file. A file past about 200 lines is a sign it does two.
- Correct first, then fast.

## TypeScript

- Strict mode. New code is `.ts` or `.tsx`; old `.js` files convert when they are touched for real work.
- No `any`, no `@ts-ignore`, no non-null `!` to quiet the compiler. Narrow the type instead.
- Types for data come from the zod schema (`z.infer`), so mock and live share one shape.
- `import type` for type-only imports.

## Naming

- Files and folders in kebab-case: `send-form.tsx`, `use-send.ts`.
- Components in PascalCase, hooks as `useThing`, constants in `UPPER_SNAKE_CASE` only when truly constant.
- Booleans read as questions: `isOpen`, `hasBalance`, `canSend`.
- Props `onX`, handlers `handleX`. Never `data`, `utils2` or `handleStuff`.

## Components

- Function components, named exports, one per file.
- A component renders. State, effects, timers and browser APIs live in custom hooks.
- No component defined inside another. Stable keys, never indexes for lists that change.
- No dead UI: no button that does nothing, no link to `#`.

## Hooks

| Job                                | Use                                   |
| ---------------------------------- | ------------------------------------- |
| Value computed from props or state | Compute it during render              |
| Several related state values       | `useReducer`                          |
| Data from mock or live APIs        | TanStack Query through a feature hook |
| Form submit with pending state     | `useActionState`, `useFormStatus`     |
| Instant feedback before the server | `useOptimistic`                       |
| Slow update that should not block  | `useTransition`, `useDeferredValue`   |
| Outside store or browser API       | `useSyncExternalStore`                |
| Real external system               | `useEffect`, as a last resort         |

A custom hook has one job, returns an object when it returns more than two values, exposes `status` (`idle`, `loading`, `success`, `error`) instead of several booleans, and cleans up after itself.

## Errors

Handle an error where it happens and show a useful state. No silent catch, no catch that returns a default. Every async screen has loading and error states.

## Styling

WorldStreet token classes only. No hex values, no Tailwind palette colours, no arbitrary sizes. See [design.md](design.md).

## Testing

- Vitest and Testing Library, tests next to the code.
- Query like a user: `getByRole`, `getByText`.
- Cover success, empty, loading and error.
- Exact `bigint` tests for amounts.
- Mock only at the boundary (`api/`).

## Comments

Few, short and plain. Why, never what. Three lines at most. No dashes, no filler, no commented-out code. See AGENTS.md section 5.

## Dependencies

Exact versions. Add with the first use, remove with the last. Check the platform or an existing package cannot do the job first.

## Security

No secrets in the repo. No `dangerouslySetInnerHTML` except for trusted generated markup such as QR codes. Validate every input. Keys follow AGENTS.md section 8.
