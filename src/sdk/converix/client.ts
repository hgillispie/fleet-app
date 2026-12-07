import * as sample from './sample-data';
import type { Aircraft, Airline, CabinFault, ContentItem, ConverixConfig, Deployment, Flight } from './types';

export class ConverixError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'ConverixError';
  }
}

/** Every Converix ground call an app can make. Screens never call fetch directly. */
export interface ConverixClient {
  listAirlines(): Promise<Airline[]>;
  listFleet(airlineId: string): Promise<Aircraft[]>;
  listContent(airlineId: string): Promise<ContentItem[]>;
  listDeployments(airlineId: string): Promise<Deployment[]>;
  getDeployment(id: string): Promise<Deployment | undefined>;
  listFlights(airlineId: string): Promise<Flight[]>;
  listCabinFaults(airlineId: string): Promise<CabinFault[]>;
  /** Approves a deployment that is awaiting approval. It moves to scheduled. */
  approveDeployment(id: string): Promise<Deployment>;
  /** Sends a deployment back to its requester with a reason. It moves to draft. */
  requestDeploymentChanges(id: string, reason: string): Promise<Deployment>;
}

export function configFromEnv(): ConverixConfig {
  return {
    baseUrl: import.meta.env.VITE_CONVERIX_API_URL ?? '',
    apiKey: import.meta.env.VITE_CONVERIX_API_KEY ?? '',
    environmentName: import.meta.env.VITE_CONVERIX_ENV_NAME ?? '',
  };
}

export function createConverixClient(config: ConverixConfig = configFromEnv()): ConverixClient {
  return config.baseUrl ? httpClient(config) : sampleClient();
}

function sampleClient(): ConverixClient {
  const respond = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(structuredClone(value)), 80));
  return {
    listAirlines: () => respond(sample.airlines),
    listFleet: (airlineId) => respond(sample.fleet.filter((a) => a.airlineId === airlineId)),
    listContent: (airlineId) => respond(sample.content.filter((c) => c.airlineId === airlineId)),
    listDeployments: (airlineId) => respond(sample.deployments.filter((d) => d.airlineId === airlineId)),
    getDeployment: (id) => respond(sample.deployments.find((d) => d.id === id)),
    listFlights: (airlineId) => respond(sample.flights.filter((f) => f.airlineId === airlineId)),
    listCabinFaults: (airlineId) => respond(sample.cabinFaults.filter((f) => f.airlineId === airlineId)),
    approveDeployment: (id) => {
      const d = findAwaiting(id);
      d.status = 'scheduled';
      return respond(d);
    },
    requestDeploymentChanges: (id, reason) => {
      const d = findAwaiting(id);
      d.status = 'draft';
      d.notes = `Changes requested: ${reason}`;
      return respond(d);
    },
  };
}

function findAwaiting(id: string): Deployment {
  const d = sample.deployments.find((x) => x.id === id);
  if (!d) throw new ConverixError('Deployment not found', 404);
  if (d.status !== 'awaiting_approval') throw new ConverixError('This deployment is no longer awaiting approval', 409);
  return d;
}

function httpClient({ baseUrl, apiKey }: ConverixConfig): ConverixClient {
  async function get<T>(path: string): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, { headers: { Authorization: `Bearer ${apiKey}` } });
    if (!res.ok) throw new ConverixError(`Converix request failed (${res.status})`, res.status);
    return res.json() as Promise<T>;
  }
  async function post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new ConverixError(`Converix request failed (${res.status})`, res.status);
    return res.json() as Promise<T>;
  }
  const q = (airlineId: string) => `?airline=${encodeURIComponent(airlineId)}`;
  return {
    listAirlines: () => get('/airlines'),
    listFleet: (id) => get(`/fleet${q(id)}`),
    listContent: (id) => get(`/content${q(id)}`),
    listDeployments: (id) => get(`/deployments${q(id)}`),
    getDeployment: (id) => get(`/deployments/${encodeURIComponent(id)}`),
    listFlights: (id) => get(`/flights${q(id)}`),
    listCabinFaults: (id) => get(`/cabin-faults${q(id)}`),
    // TODO(converix-api): POST /deployments/:id/approve
    approveDeployment: (id) => post(`/deployments/${encodeURIComponent(id)}/approve`, {}),
    // TODO(converix-api): POST /deployments/:id/request-changes { reason }
    requestDeploymentChanges: (id, reason) => post(`/deployments/${encodeURIComponent(id)}/request-changes`, { reason }),
  };
}
