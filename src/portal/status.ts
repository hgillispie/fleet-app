/**
 * One place for how Converix statuses are worded and colored.
 * Every page and module uses these maps so the same status always reads the same way.
 */
import type { FleetCellState, Tone } from '@/design-system';
import type {
  AircraftDeploymentState,
  ContentStatus,
  DeploymentStatus,
  FaultSeverity,
  FlightStatus,
  LoadItemStatus,
  SyncStatus,
} from '@/sdk/converix';

type StatusMap<K extends string> = Record<K, { label: string; tone: Tone }>;

export const syncStatus: StatusMap<SyncStatus> = {
  synced: { label: 'Synced', tone: 'ok' },
  syncing: { label: 'Syncing', tone: 'info' },
  behind: { label: 'Behind', tone: 'warn' },
  offline: { label: 'Offline', tone: 'neutral' },
};

export const contentStatus: StatusMap<ContentStatus> = {
  ready: { label: 'Ready', tone: 'ok' },
  in_review: { label: 'In review', tone: 'info' },
  missing_assets: { label: 'Missing assets', tone: 'critical' },
  expiring: { label: 'Expiring', tone: 'warn' },
};

export const deploymentStatus: StatusMap<DeploymentStatus> = {
  draft: { label: 'Draft', tone: 'neutral' },
  awaiting_approval: { label: 'Awaiting approval', tone: 'warn' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  in_progress: { label: 'In progress', tone: 'info' },
  completed: { label: 'Completed', tone: 'ok' },
  failed: { label: 'Failed', tone: 'critical' },
};

export const flightStatus: StatusMap<FlightStatus> = {
  on_time: { label: 'On time', tone: 'ok' },
  boarding: { label: 'Boarding', tone: 'info' },
  departed: { label: 'Departed', tone: 'neutral' },
  delayed: { label: 'Delayed', tone: 'warn' },
  cancelled: { label: 'Cancelled', tone: 'critical' },
  diverted: { label: 'Diverted', tone: 'critical' },
};

export const faultSeverity: StatusMap<FaultSeverity> = {
  fix_before_departure: { label: 'Fix before departure', tone: 'critical' },
  deferrable: { label: 'Deferrable', tone: 'warn' },
  monitor: { label: 'Monitor', tone: 'neutral' },
};

export const targetCell: Record<AircraftDeploymentState, FleetCellState> = {
  complete: 'ok',
  in_progress: 'progress',
  pending: 'pending',
  behind: 'warn',
  failed: 'critical',
};

export const syncCell: Record<SyncStatus, FleetCellState> = {
  synced: 'ok',
  syncing: 'progress',
  behind: 'warn',
  offline: 'critical',
};

/** Legend wording for a fleet strip colored by sync status. */
export const syncCellLabels: Partial<Record<FleetCellState, string>> = {
  ok: 'Synced',
  progress: 'Syncing',
  warn: 'Behind',
  critical: 'Offline',
};

export const loadItemStatus: StatusMap<LoadItemStatus> = {
  loaded: { label: 'Loaded', tone: 'ok' },
  transferring: { label: 'Transferring', tone: 'info' },
  queued: { label: 'Queued', tone: 'neutral' },
  checksum_mismatch: { label: 'Checksum mismatch', tone: 'critical' },
  missing_source: { label: 'Missing source file', tone: 'critical' },
};

export const targetState: StatusMap<AircraftDeploymentState> = {
  complete: { label: 'Complete', tone: 'ok' },
  in_progress: { label: 'Loading', tone: 'info' },
  pending: { label: 'Waiting', tone: 'neutral' },
  behind: { label: 'Behind', tone: 'warn' },
  failed: { label: 'Errors', tone: 'critical' },
};
