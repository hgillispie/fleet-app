# Ground Portal: instructions for AI agents

This is Panasonic's Ground Portal, the web portal airlines use to manage their fleet, content and deployments. People prompting you here are Panasonic designers, product managers and engineers. Keep every change inside the patterns below so it arrives as a clean pull request engineering can merge without rework.

## Data: only through the Converix SDK
- Import data hooks and types from `@/sdk/converix`: `useFleet`, `useContent`, `useDeployments`, `useDeployment(id)`, `useFlights`, `useCabinFaults`, plus `useConverix()` for the current airline.
- The SDK talks to the Converix API at `VITE_CONVERIX_API_URL` with `VITE_CONVERIX_API_KEY`. In development that is the Converix dev environment; production values are injected at deploy time. Never hard-code URLs or keys.
- Never call `fetch` in a page, and never hard-code tail numbers, flights, dates or counts.
- Wrap every query in `<QueryView query={...}>` from `@/portal/QueryView` so loading and error states are handled the same way everywhere.
- Format with the SDK helpers: `formatAgo`, `formatDate`, `formatShortDate`, `formatSize`, `formatDuration`.
- If a feature needs a call the SDK doesn't expose, add it to the SDK: a method on both clients in `client.ts` (HTTP and sample data), a hook in `hooks.ts`, types in `types.ts` if needed. Mark the endpoint with `// TODO(converix-api): METHOD /path` so the platform team can confirm it.
- `dev-api/` stands in for the Converix dev environment, which the platform team owns. Read it to learn which endpoints exist and what they return. Don't edit it to make a feature work; if an endpoint is missing, say so.

## UI: only from the design system
- Build every screen from `@/design-system`: `Page`, `PageHeader`, `Panel`, `SummaryStrip`, `DataTable`, `CellStack`, `StatusTag`, `Button`, `Toolbar`, `SearchInput`, `Select`, `Tabs`, `Progress`, `FleetStrip`, `DescriptionList`, `AttentionList`, `EmptyState`.
- Word and color statuses with the maps in `@/portal/status`. Add new statuses there, not inline.
- Style only with the `--gp-*` variables in `src/design-system/tokens.css`. No raw hex values, no new fonts, no Tailwind or other CSS frameworks, no icon libraries (add icons to `src/portal/icons.tsx`).
- Layout pattern for every page: `PageHeader`, then an optional `SummaryStrip`, then `Panel`s holding tables or lists. Tables are the main element; avoid decorative cards, gradients and large hero numbers.
- Copy: sentence case, plain verbs, no exclamation marks. Buttons say exactly what they do ("Approve", "Retry failed aircraft").

## Structure
- Pages live in `src/portal/pages/` (sub-components in a folder named for the page) and are registered in `src/portal/routes.tsx`; the sidebar reads the `nav` entries.
- Links use `Link` and `navigate` from `@/portal/router`.
- TypeScript strict mode. Run `npm run typecheck` before finishing.
- Name components for what they show (`ApprovalQueue`, not `Panel2`).

## Refactoring legacy tools
- When rebuilding a legacy screen from a screenshot, keep its information and the names of its actions, but use this repo's layout pattern and components rather than copying the old layout. Note in the page's header comment which legacy screen it replaces.
