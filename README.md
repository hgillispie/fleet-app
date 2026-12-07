# Ground Portal (fleet app)

Panasonic's Ground Portal: the web portal airlines use to manage their fleet, content and deployments. This repo is what Panasonic's own product, design and engineering teams work in, and the target for refactoring legacy tools.

> Demo build: a stand-in built to Panasonic's architecture. SDK shapes and data are illustrative, and the airlines (Aurora Air, Meridian Airways) are fictional.

## Run it

```bash
npm install
npm run dev    # app and Converix dev API on http://localhost:5173
```

## How it connects to data

```
 Page (React)  ──▶  Converix SDK hooks  ──▶  HTTPS + API key  ──▶  Converix API
 src/portal         src/sdk/converix         VITE_CONVERIX_API_URL    dev: dev-api/ (this repo)
                                             VITE_CONVERIX_API_KEY    real: Panasonic dev/staging
```

- Pages never call APIs directly. They use SDK hooks, and the SDK calls the URL and key from environment variables.
- In development the URL points at `dev-api/`, a stand-in for the Converix dev environment that runs inside the same dev server (`npm run dev` starts both). The in-progress content cycle advances one aircraft every 15 seconds, so the data visibly moves.
- To connect to Panasonic's real dev or staging API, change `VITE_CONVERIX_API_URL` and `VITE_CONVERIX_API_KEY` in Builder's project settings. No code changes, and nothing to deploy separately.
- APIs on a private network are reached through Builder's static outbound IP (allowlisted by Panasonic), or a Dedicated Runtime with Google Private Service Connect or AWS PrivateLink.
- Production keys are never in the repo or in Builder: the deploy pipeline injects them after engineering review.

## Set up in Builder

1. Connect this GitHub repo as a project. Auto Setup reads `package.json`: install `npm install`, dev `npm run dev`, port `5173`.
2. In Project Settings, Environment Variables, add the values from `.env.development` (`VITE_CONVERIX_API_URL`, `VITE_CONVERIX_API_KEY`, `VITE_CONVERIX_ENV_NAME`). Mark the key as secret.
3. Builder reads `AGENTS.md` and `.builderrules`. Run design system indexing on `src/design-system/`.

## Demo material

- `docs/prd/deployment-approvals.md`: PRD for the internal-team prompt.
- `docs/legacy/content-load-manager.png`: legacy desktop screen for the refactor prompt.
- Branches `demo/1-deployment-approvals` and `demo/3-legacy-refactor`: finished results of those prompts.
