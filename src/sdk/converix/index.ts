/**
 * Converix ground SDK (starter-template build).
 *
 *   import { useFleet, useDeployments, formatAgo } from '@/sdk/converix';
 *
 * Data comes from the Converix ground API at VITE_CONVERIX_API_URL. With no URL
 * configured the SDK serves its bundled sample data, so templates work out of the box.
 */
export * from './types';
export * from './format';
export { createConverixClient, configFromEnv, ConverixError, type ConverixClient } from './client';
export {
  ConverixProvider,
  useConverix,
  useFleet,
  useContent,
  useDeployments,
  useDeployment,
  useFlights,
  useCabinFaults,
  useDeploymentReview,
  type Query,
} from './hooks';
