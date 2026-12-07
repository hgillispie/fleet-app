import * as sample from './sample-data';
import type { Aircraft, AircraftLoadPlan, Airline, CabinFault, ContentItem, ConverixConfig, Deployment, Flight } from './types';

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
  /** The content load plan for one aircraft: files, sizes and transfer status. */
  getLoadPlan(tail: string): Promise<AircraftLoadPlan | undefined>;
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
    getLoadPlan: (tail) => respond(sample.loadPlanFor(tail)),
  };
}

function httpClient({ baseUrl, apiKey }: ConverixConfig): ConverixClient {
  async function get<T>(path: string): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, { headers: { Authorization: `Bearer ${apiKey}` } });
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
    // TODO(converix-api): GET /aircraft/:tail/load-plan (replaces Content Load Manager's plan view)
    getLoadPlan: (tail) => get(`/aircraft/${encodeURIComponent(tail)}/load-plan`),
  };
}
