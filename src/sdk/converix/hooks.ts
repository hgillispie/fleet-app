import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createConverixClient, type ConverixClient } from './client';
import type { Aircraft, Airline, CabinFault, ContentItem, Deployment, Flight } from './types';

interface ConverixContextValue {
  client: ConverixClient;
  airlines: Airline[];
  airline: Airline | undefined;
  setAirlineId: (id: string) => void;
}

const ConverixContext = createContext<ConverixContextValue | null>(null);

/** Wrap the app once. Provides the client and the airline (tenant) being viewed. */
export function ConverixProvider({ children, client }: { children: ReactNode; client?: ConverixClient }) {
  const clientRef = useRef(client ?? createConverixClient());
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [airlineId, setAirlineId] = useState<string>();

  useEffect(() => {
    clientRef.current.listAirlines().then((list) => {
      setAirlines(list);
      setAirlineId((current) => current ?? list[0]?.id);
    });
  }, []);

  const value = useMemo<ConverixContextValue>(
    () => ({ client: clientRef.current, airlines, airline: airlines.find((a) => a.id === airlineId), setAirlineId }),
    [airlines, airlineId],
  );
  return createElement(ConverixContext.Provider, { value }, children);
}

export function useConverix(): ConverixContextValue {
  const ctx = useContext(ConverixContext);
  if (!ctx) throw new Error('useConverix must be used inside <ConverixProvider>');
  return ctx;
}

export interface Query<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  refresh: () => void;
}

function useQuery<T>(
  fetcher: (client: ConverixClient, airlineId: string) => Promise<T>,
  deps: unknown[] = [],
  /** Refetch on an interval, for data that changes while the page is open. */
  refreshMs?: number,
): Query<T> {
  const { client, airline } = useConverix();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const airlineId = airline?.id;

  const load = useCallback(() => {
    if (!airlineId) return;
    fetcherRef
      .current(client, airlineId)
      .then((d) => {
        setData(d);
        setError(undefined);
      })
      .catch((e: Error) => setError(e))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, airlineId, ...deps]);

  useEffect(load, [load]);
  useEffect(() => {
    if (!refreshMs) return;
    const id = setInterval(load, refreshMs);
    return () => clearInterval(id);
  }, [load, refreshMs]);
  return { data, error, loading, refresh: load };
}

/** Fleet and deployment data changes while a page is open, so those queries refetch on this interval. */
const LIVE_REFRESH_MS = 15_000;

/** The current airline's aircraft. */
export const useFleet = () => useQuery<Aircraft[]>((c, id) => c.listFleet(id), [], LIVE_REFRESH_MS);
/** The current airline's content library. */
export const useContent = () => useQuery<ContentItem[]>((c, id) => c.listContent(id));
/** The current airline's deployments, newest schedule first. */
export const useDeployments = () =>
  useQuery<Deployment[]>(
    (c, id) => c.listDeployments(id).then((d) => d.sort((a, b) => b.scheduledFor.localeCompare(a.scheduledFor))),
    [],
    LIVE_REFRESH_MS,
  );
/** One deployment with its per-aircraft targets. */
export const useDeployment = (deploymentId: string) =>
  useQuery<Deployment | undefined>((c) => c.getDeployment(deploymentId), [deploymentId], LIVE_REFRESH_MS);
/** Today's flights for the current airline, by scheduled departure. */
export const useFlights = () => useQuery<Flight[]>((c, id) => c.listFlights(id));
/** Open and deferred cabin faults reported by aircraft systems. */
export const useCabinFaults = () => useQuery<CabinFault[]>((c, id) => c.listCabinFaults(id));

/** Approve or send back a deployment that is awaiting approval. */
export function useDeploymentReview() {
  const { client } = useConverix();
  return useMemo(
    () => ({
      approve: (id: string) => client.approveDeployment(id),
      requestChanges: (id: string, reason: string) => client.requestDeploymentChanges(id, reason),
    }),
    [client],
  );
}
