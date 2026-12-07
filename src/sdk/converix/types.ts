/**
 * Converix ground SDK types.
 * Illustrative shapes for the starter template; replace with the published SDK types.
 */

export interface Airline {
  id: string;
  name: string;
  code: string;
}

export type AircraftType = 'A321neo' | 'A350-900' | '787-9' | '737 MAX 8';
export type SystemGeneration = 'Gen 3' | 'Gen 4' | 'Converix';
export type SyncStatus = 'synced' | 'syncing' | 'behind' | 'offline';

export interface Aircraft {
  tail: string;
  airlineId: string;
  type: AircraftType;
  system: SystemGeneration;
  softwareVersion: string;
  contentCycle: string;
  syncStatus: SyncStatus;
  /** Minutes since the aircraft last completed a sync with the ground. */
  lastSyncMinutesAgo: number;
  /** Current or next flight number, if the aircraft is in service today. */
  flightNumber?: string;
  openCabinFaults: number;
}

export type ContentType = 'Movie' | 'TV series' | 'Audio' | 'Destination guide' | 'Portal page';
export type ContentStatus = 'ready' | 'in_review' | 'missing_assets' | 'expiring';

export interface ContentItem {
  id: string;
  airlineId: string;
  title: string;
  type: ContentType;
  languages: number;
  /** ISO dates of the licence window. */
  windowStart: string;
  windowEnd: string;
  cycle: string;
  status: ContentStatus;
  sizeGb: number;
}

export type DeploymentKind = 'Content cycle' | 'Portal update' | 'Software' | 'Configuration';
export type DeploymentStatus = 'draft' | 'awaiting_approval' | 'scheduled' | 'in_progress' | 'completed' | 'failed';
export type AircraftDeploymentState = 'complete' | 'in_progress' | 'pending' | 'behind' | 'failed';

export interface Deployment {
  id: string;
  airlineId: string;
  name: string;
  kind: DeploymentKind;
  status: DeploymentStatus;
  /** ISO date. */
  scheduledFor: string;
  createdBy: string;
  /** Who must approve before it goes out, when status is awaiting_approval. */
  approver?: string;
  itemCount: number;
  sizeGb: number;
  targets: Array<{ tail: string; state: AircraftDeploymentState }>;
  notes?: string;
}

export type FlightStatus = 'on_time' | 'boarding' | 'departed' | 'delayed' | 'cancelled' | 'diverted';

export interface Flight {
  id: string;
  airlineId: string;
  flightNumber: string;
  tail: string;
  origin: string;
  destination: string;
  /** Scheduled departure, local "HH:MM". */
  scheduledDeparture: string;
  status: FlightStatus;
  delayMinutes: number;
  /** Plain-language reason for a delay, cancellation or diversion. */
  disruptionReason?: string;
  passengers: number;
  /** Passengers whose onward connection is at risk because of this flight. */
  connectionsAtRisk: number;
  connectivity: 'online' | 'limited' | 'offline';
}

export type CabinSystem = 'Seat display' | 'Wi-Fi' | 'Galley' | 'Cabin lighting' | 'Audio and PA' | 'Power outlets';
export type FaultSeverity = 'fix_before_departure' | 'deferrable' | 'monitor';

export interface CabinFault {
  id: string;
  airlineId: string;
  tail: string;
  system: CabinSystem;
  location: string;
  description: string;
  severity: FaultSeverity;
  reportedMinutesAgo: number;
  status: 'open' | 'deferred';
}

export interface ConverixConfig {
  /** Base URL of a Converix ground API. Empty means the SDK serves bundled sample data. */
  baseUrl: string;
  apiKey: string;
  /** Display name of the connected environment, for example "Converix dev". */
  environmentName: string;
}

export type LoadItemStatus = 'loaded' | 'transferring' | 'queued' | 'checksum_mismatch' | 'missing_source';

export interface LoadPlanItem {
  id: string;
  fileName: string;
  title: string;
  type: ContentType;
  languages: string[];
  sizeMb: number | null;
  status: LoadItemStatus;
  /** 0 to 100, for an item that is transferring. */
  progress?: number;
}

/** What a content load sends to one aircraft, and how far along it is. */
export interface AircraftLoadPlan {
  tail: string;
  planName: string;
  storageFreeGb: number;
  storageTotalGb: number;
  loadWindow: string;
  link: 'Gatelink (Wi-Fi)' | 'Cellular' | 'Portable loader';
  items: LoadPlanItem[];
}
