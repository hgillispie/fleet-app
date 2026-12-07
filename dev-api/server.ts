/**
 * Converix dev environment (stand-in).
 *
 * A small HTTP API mounted on the dev server at /converix-dev-api/v1, so the app
 * talks to a backend over the network with an API key, exactly as it would to
 * Panasonic's real dev or staging environment. Point VITE_CONVERIX_API_URL at the
 * real environment and this file is no longer used.
 *
 * State lives in memory and resets when the dev server restarts. The in-progress
 * content cycle advances one aircraft every 15 seconds, so the data visibly moves.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as seed from '../src/sdk/converix/sample-data';
import type { Deployment } from '../src/sdk/converix/types';

// Accepts the key the project is configured with (Builder project settings set it for both sides),
// so the app and its dev API can't drift apart.
const API_KEY = process.env.CONVERIX_DEV_API_KEY || process.env.VITE_CONVERIX_API_KEY || 'converix-dev-key';
const STEP_MS = 15_000;
const bootedAt = Date.now();

const db = {
  airlines: structuredClone(seed.airlines),
  fleet: structuredClone(seed.fleet),
  content: structuredClone(seed.content),
  deployments: structuredClone(seed.deployments),
  flights: structuredClone(seed.flights),
  cabinFaults: structuredClone(seed.cabinFaults),
};
let stepsApplied = 0;

/** Moves the in-progress content cycle forward one aircraft per step since boot. */
function advance() {
  const due = Math.floor((Date.now() - bootedAt) / STEP_MS);
  while (stepsApplied < due) {
    stepsApplied++;
    for (const d of db.deployments.filter((x) => x.status === 'in_progress')) {
      const transferring = d.targets.find((t) => t.state === 'in_progress');
      if (transferring) transferring.state = 'complete';
      const next = d.targets.find((t) => t.state === 'pending');
      if (next) next.state = 'in_progress';
      if (d.targets.every((t) => t.state === 'complete')) d.status = 'completed';
    }
  }
}

function minutesSinceBoot() {
  return (Date.now() - bootedAt) / 60_000;
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function awaitingApproval(id: string): Deployment | { error: number; message: string } {
  const d = db.deployments.find((x) => x.id === id);
  if (!d) return { error: 404, message: 'Deployment not found' };
  if (d.status !== 'awaiting_approval') return { error: 409, message: 'This deployment is no longer awaiting approval' };
  return d;
}

type Handler = (params: Record<string, string>, query: URLSearchParams, req: IncomingMessage) => unknown | Promise<unknown>;

const routes: Array<{ method: string; pattern: RegExp; keys: string[]; handle: Handler }> = [];
function route(method: string, path: string, handle: Handler) {
  const keys: string[] = [];
  const pattern = new RegExp(`^${path.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)'))}$`);
  routes.push({ method, pattern, keys, handle });
}

const byAirline = <T extends { airlineId: string }>(list: T[], q: URLSearchParams) => list.filter((x) => x.airlineId === q.get('airline'));

route('GET', '/airlines', () => db.airlines);
route('GET', '/fleet', (_, q) =>
  byAirline(db.fleet, q).map((a) => ({ ...a, lastSyncMinutesAgo: Math.round(a.lastSyncMinutesAgo + minutesSinceBoot()) })),
);
route('GET', '/content', (_, q) => byAirline(db.content, q));
route('GET', '/deployments', (_, q) => byAirline(db.deployments, q));
route('GET', '/deployments/:id', (p) => db.deployments.find((d) => d.id === p.id) ?? null);
route('GET', '/flights', (_, q) => byAirline(db.flights, q));
route('GET', '/cabin-faults', (_, q) => byAirline(db.cabinFaults, q));
route('GET', '/aircraft/:tail/load-plan', (p) => seed.loadPlanFor(p.tail, db.deployments) ?? null);

route('POST', '/deployments/:id/approve', (p) => {
  const d = awaitingApproval(p.id);
  if ('error' in d) return d;
  d.status = 'scheduled';
  return d;
});

route('POST', '/deployments/:id/request-changes', async (p, _, req) => {
  const d = awaitingApproval(p.id);
  if ('error' in d) return d;
  const { reason } = await readBody(req);
  d.status = 'draft';
  d.notes = `Changes requested: ${String(reason ?? '')}`;
  return d;
});

/** Connect-style middleware; `req.url` is relative to the mount point. */
export async function converixDevApi(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://dev');
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/health') return send(res, 200, { ok: true, environment: 'converix-dev' });
  if (req.headers.authorization !== `Bearer ${API_KEY}`) {
    return send(res, 401, { error: 'unauthorized', message: 'Missing or invalid API key' });
  }

  advance();
  for (const r of routes) {
    const m = r.method === req.method ? path.match(r.pattern) : null;
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    const result = await r.handle(params, url.searchParams, req);
    if (result && typeof result === 'object' && 'error' in result && typeof (result as { error: unknown }).error === 'number') {
      const e = result as { error: number; message: string };
      return send(res, e.error, { error: e.error, message: e.message });
    }
    if (result === null) return send(res, 404, { error: 404, message: 'Not found' });
    // Simulate a realistic round trip.
    await new Promise((r) => setTimeout(r, 60 + Math.random() * 120));
    return send(res, 200, result);
  }
  return send(res, 404, { error: 404, message: `No route for ${req.method} ${path}` });
}
