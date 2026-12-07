/**
 * Bundled sample data, served when no Converix API URL is configured.
 * Deterministic (seeded), so screens look the same on every load.
 * Airlines are fictional.
 */
import type {
  Aircraft,
  AircraftDeploymentState,
  AircraftLoadPlan,
  AircraftType,
  Airline,
  CabinFault,
  CabinSystem,
  ContentItem,
  ContentStatus,
  ContentType,
  Deployment,
  FaultSeverity,
  Flight,
  FlightStatus,
  LoadPlanItem,
  SyncStatus,
  SystemGeneration,
} from './types';

function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)];
}

function weighted<T>(rand: () => number, items: ReadonlyArray<[T, number]>): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let n = rand() * total;
  for (const [v, w] of items) {
    if ((n -= w) <= 0) return v;
  }
  return items[items.length - 1][0];
}

export const airlines: Airline[] = [
  { id: 'aurora', name: 'Aurora Air', code: 'AUR' },
  { id: 'meridian', name: 'Meridian Airways', code: 'MDA' },
];

interface FleetPlan {
  airlineId: string;
  prefix: string;
  suffix: string;
  start: number;
  mix: ReadonlyArray<[AircraftType, number]>;
  seed: number;
}

const fleetPlans: FleetPlan[] = [
  {
    airlineId: 'aurora',
    prefix: 'N',
    suffix: 'AR',
    start: 401,
    seed: 11,
    mix: [
      ['A321neo', 22],
      ['737 MAX 8', 12],
      ['787-9', 8],
      ['A350-900', 6],
    ],
  },
  {
    airlineId: 'meridian',
    prefix: 'N',
    suffix: 'MD',
    start: 201,
    seed: 29,
    mix: [
      ['A321neo', 14],
      ['787-9', 10],
      ['A350-900', 8],
    ],
  },
];

const systemFor: Record<AircraftType, ReadonlyArray<[SystemGeneration, number]>> = {
  A321neo: [
    ['Gen 3', 3],
    ['Gen 4', 6],
    ['Converix', 1],
  ],
  '737 MAX 8': [
    ['Gen 3', 6],
    ['Gen 4', 4],
  ],
  '787-9': [
    ['Gen 4', 7],
    ['Converix', 3],
  ],
  'A350-900': [
    ['Gen 4', 3],
    ['Converix', 7],
  ],
};

const softwareFor: Record<SystemGeneration, string[]> = {
  'Gen 3': ['3.18.4', '3.18.4', '3.17.9'],
  'Gen 4': ['4.13.0', '4.13.0', '4.12.2'],
  Converix: ['1.2.0', '1.2.0', '1.1.3'],
};

function buildFleet(plan: FleetPlan, airlineCode: string): Aircraft[] {
  const rand = seeded(plan.seed);
  const out: Aircraft[] = [];
  const usedFlights = new Set<number>();
  const nextFlight = () => {
    let f = 100 + Math.floor(rand() * 800);
    while (usedFlights.has(f)) f += 7;
    usedFlights.add(f);
    return f;
  };
  let n = plan.start;
  for (const [type, count] of plan.mix) {
    for (let i = 0; i < count; i++) {
      const system = weighted(rand, systemFor[type]);
      const syncStatus = weighted<SyncStatus>(rand, [
        ['synced', 30],
        ['syncing', 9],
        ['behind', 4],
        ['offline', 2],
      ]);
      const inService = syncStatus !== 'offline' && rand() > 0.25;
      out.push({
        tail: `${plan.prefix}${n++}${plan.suffix}`,
        airlineId: plan.airlineId,
        type,
        system,
        softwareVersion: pick(rand, softwareFor[system]),
        contentCycle: syncStatus === 'behind' ? 'Dec 2026' : 'Jan 2027',
        syncStatus,
        lastSyncMinutesAgo:
          syncStatus === 'offline'
            ? 2880 + Math.floor(rand() * 4000)
            : syncStatus === 'behind'
              ? 720 + Math.floor(rand() * 2000)
              : Math.floor(rand() * 240),
        flightNumber: inService ? `${airlineCode} ${nextFlight()}` : undefined,
        openCabinFaults: weighted(rand, [
          [0, 14],
          [1, 4],
          [2, 2],
          [3, 1],
        ]),
      });
    }
  }
  return out;
}

export const fleet: Aircraft[] = fleetPlans.flatMap((p) => buildFleet(p, airlines.find((a) => a.id === p.airlineId)!.code));

/* ---------- Content ---------- */

const contentCatalog: Array<[string, ContentType]> = [
  ['The Long Meridian', 'Movie'],
  ['Harbor Lights', 'Movie'],
  ['Northbound', 'Movie'],
  ['A Quiet Altitude', 'Movie'],
  ['The Cartographer', 'Movie'],
  ['Saltwater Summer', 'Movie'],
  ['Fieldnotes from Patagonia', 'Movie'],
  ['Second Shift', 'TV series'],
  ['The Kitchen at Number Nine', 'TV series'],
  ['Small Planet, Big Weather', 'TV series'],
  ['Courtside', 'TV series'],
  ['Night Train Stories', 'TV series'],
  ['Morning Jazz Selection', 'Audio'],
  ['Focus and Calm', 'Audio'],
  ['Kids Sing-Along', 'Audio'],
  ['Podcast picks: December', 'Audio'],
  ['Lisbon in 48 hours', 'Destination guide'],
  ['Getting around Tokyo', 'Destination guide'],
  ['Reykjavik on a layover', 'Destination guide'],
  ['Mexico City food guide', 'Destination guide'],
  ['Wi-Fi plans and pricing', 'Portal page'],
  ['Holiday dining menu', 'Portal page'],
  ['Arrival and connections', 'Portal page'],
  ['Loyalty programme sign-up', 'Portal page'],
];

function buildContent(airlineId: string, seed: number): ContentItem[] {
  const rand = seeded(seed);
  return contentCatalog.map(([title, type], i) => {
    const status = weighted<ContentStatus>(rand, [
      ['ready', 14],
      ['in_review', 3],
      ['missing_assets', 2],
      ['expiring', 1],
    ]);
    const startMonth = pick(rand, ['2026-11-01', '2026-12-01', '2027-01-01']);
    return {
      id: `${airlineId}-c${i + 1}`,
      airlineId,
      title,
      type,
      languages: type === 'Portal page' ? 4 : 2 + Math.floor(rand() * 9),
      windowStart: startMonth,
      windowEnd: status === 'expiring' ? '2026-12-31' : pick(rand, ['2027-03-31', '2027-06-30', '2027-12-31']),
      cycle: startMonth === '2027-01-01' ? 'Jan 2027' : 'Dec 2026',
      status,
      sizeGb:
        type === 'Movie' ? 2.4 + Math.round(rand() * 30) / 10 : type === 'TV series' ? 3 + Math.round(rand() * 60) / 10 : type === 'Audio' ? 0.4 + Math.round(rand() * 8) / 10 : 0.1,
    };
  });
}

export const content: ContentItem[] = [...buildContent('aurora', 5), ...buildContent('meridian', 7)];

/* ---------- Deployments ---------- */

function targetsFor(airlineId: string, seed: number, filter: (a: Aircraft) => boolean, states: ReadonlyArray<[AircraftDeploymentState, number]>) {
  const rand = seeded(seed);
  return fleet
    .filter((a) => a.airlineId === airlineId && filter(a))
    .map((a) => ({
      tail: a.tail,
      state: a.syncStatus === 'behind' && states.length > 1 ? ('behind' as const) : weighted(rand, states),
    }));
}

function buildDeployments(airlineId: string, offset: number): Deployment[] {
  return [
    {
      id: `${airlineId}-d1`,
      airlineId,
      name: 'January 2027 content cycle',
      kind: 'Content cycle',
      status: 'in_progress',
      scheduledFor: '2026-12-01',
      createdBy: 'Dana Whitfield',
      itemCount: 186,
      sizeGb: 412,
      targets: targetsFor(airlineId, 3 + offset, () => true, [
        ['complete', 13],
        ['in_progress', 5],
        ['pending', 3],
        ['failed', 1],
      ]),
    },
    {
      id: `${airlineId}-d2`,
      airlineId,
      name: 'Seatback software 4.13.0',
      kind: 'Software',
      status: 'awaiting_approval',
      scheduledFor: '2027-01-05',
      createdBy: 'Platform release team',
      approver: 'Airline IFE manager',
      itemCount: 1,
      sizeGb: 3.8,
      targets: targetsFor(airlineId, 5 + offset, (a) => a.system === 'Gen 4', [['pending', 1]]),
      notes: 'Fixes audio desync on 787-9 seat displays and adds two new interface languages.',
    },
    {
      id: `${airlineId}-d3`,
      airlineId,
      name: 'Destination guides refresh',
      kind: 'Content cycle',
      status: 'awaiting_approval',
      scheduledFor: '2026-12-14',
      createdBy: 'Content operations',
      approver: 'Airline content lead',
      itemCount: 12,
      sizeGb: 1.6,
      targets: targetsFor(airlineId, 7 + offset, () => true, [['pending', 1]]),
      notes: 'Replaces four expiring guides and adds Lisbon and Reykjavik layover guides.',
    },
    {
      id: `${airlineId}-d4`,
      airlineId,
      name: 'Wi-Fi portal: holiday pricing',
      kind: 'Portal update',
      status: 'scheduled',
      scheduledFor: '2026-12-18',
      createdBy: 'Digital team',
      itemCount: 3,
      sizeGb: 0.02,
      targets: targetsFor(airlineId, 9 + offset, (a) => a.system !== 'Gen 3', [['pending', 1]]),
    },
    {
      id: `${airlineId}-d5`,
      airlineId,
      name: 'December 2026 content cycle',
      kind: 'Content cycle',
      status: 'completed',
      scheduledFor: '2026-11-01',
      createdBy: 'Dana Whitfield',
      itemCount: 174,
      sizeGb: 398,
      targets: targetsFor(airlineId, 11 + offset, () => true, [['complete', 1]]),
    },
    {
      id: `${airlineId}-d6`,
      airlineId,
      name: 'Converix pilot configuration',
      kind: 'Configuration',
      status: 'draft',
      scheduledFor: '2027-02-01',
      createdBy: 'Platform release team',
      itemCount: 6,
      sizeGb: 0.3,
      targets: targetsFor(airlineId, 13 + offset, (a) => a.system === 'Converix', [['pending', 1]]),
    },
  ];
}

export const deployments: Deployment[] = [...buildDeployments('aurora', 0), ...buildDeployments('meridian', 100)];

/* ---------- Flights ---------- */

const routes: Record<string, Array<[string, string]>> = {
  aurora: [
    ['BOS', 'LIS'],
    ['BOS', 'KEF'],
    ['JFK', 'MEX'],
    ['BOS', 'ORD'],
    ['JFK', 'LAX'],
    ['BOS', 'MIA'],
    ['JFK', 'SFO'],
    ['BOS', 'DEN'],
    ['JFK', 'NRT'],
    ['BOS', 'ATL'],
  ],
  meridian: [
    ['SEA', 'NRT'],
    ['SEA', 'LAX'],
    ['SFO', 'HNL'],
    ['SEA', 'ANC'],
    ['SFO', 'MEX'],
    ['SEA', 'DEN'],
  ],
};

const disruptionReasons: Partial<Record<FlightStatus, string[]>> = {
  delayed: ['Late inbound aircraft', 'Air traffic control flow program', 'Crew rest requirement', 'De-icing queue', 'Cabin defect rectification'],
  cancelled: ['Aircraft technical issue', 'Crew unavailable'],
  diverted: ['Weather at destination', 'Medical event on board'],
};

function buildFlights(airlineId: string, seed: number): Flight[] {
  const rand = seeded(seed);
  const tails = fleet.filter((a) => a.airlineId === airlineId && a.flightNumber);
  return tails.map((a, i) => {
    const [origin, destination] = pick(rand, routes[airlineId]);
    const status = weighted<FlightStatus>(rand, [
      ['on_time', 10],
      ['boarding', 2],
      ['departed', 6],
      ['delayed', 4],
      ['cancelled', 1],
      ['diverted', 1],
    ]);
    const hour = 6 + Math.floor((i / tails.length) * 16);
    const minute = pick(rand, ['00', '10', '25', '40', '55']);
    const passengers = 120 + Math.floor(rand() * 180);
    const disrupted = status === 'delayed' || status === 'cancelled' || status === 'diverted';
    return {
      id: `${airlineId}-f${i + 1}`,
      airlineId,
      flightNumber: a.flightNumber!,
      tail: a.tail,
      origin,
      destination,
      scheduledDeparture: `${String(hour).padStart(2, '0')}:${minute}`,
      status,
      delayMinutes: status === 'delayed' ? pick(rand, [25, 40, 55, 75, 110, 150]) : 0,
      disruptionReason: disrupted ? pick(rand, disruptionReasons[status]!) : undefined,
      passengers,
      connectionsAtRisk: disrupted ? Math.floor(passengers * (0.05 + rand() * 0.2)) : 0,
      connectivity: weighted(rand, [
        ['online', 8],
        ['limited', 2],
        ['offline', 1],
      ]),
    };
  });
}

export const flights: Flight[] = [...buildFlights('aurora', 17), ...buildFlights('meridian', 19)].sort((a, b) =>
  a.scheduledDeparture.localeCompare(b.scheduledDeparture),
);

/* ---------- Cabin faults ---------- */

const faultTemplates: Array<[CabinSystem, string, string, FaultSeverity]> = [
  ['Seat display', 'Seat 23C', 'Display unresponsive to touch', 'deferrable'],
  ['Seat display', 'Seat 4A', 'No audio on headphone jack', 'deferrable'],
  ['Wi-Fi', 'Forward cabin', 'Access point offline', 'deferrable'],
  ['Galley', 'Aft galley', 'Chiller G2 above 5°C', 'fix_before_departure'],
  ['Cabin lighting', 'Rows 30–34', 'Reading lights not responding', 'monitor'],
  ['Audio and PA', 'Rear cabin', 'PA volume low in rear cabin', 'fix_before_departure'],
  ['Power outlets', 'Row 18', 'USB-C outlets not charging', 'monitor'],
  ['Seat display', 'Seat 41F', 'Screen flickers during playback', 'monitor'],
  ['Wi-Fi', 'Whole cabin', 'Portal loads slowly', 'monitor'],
  ['Galley', 'Forward galley', 'Oven 1 fault code E04', 'deferrable'],
];

function buildFaults(): CabinFault[] {
  const rand = seeded(41);
  const out: CabinFault[] = [];
  for (const a of fleet) {
    for (let i = 0; i < a.openCabinFaults; i++) {
      const [system, location, description, severity] = pick(rand, faultTemplates);
      out.push({
        id: `${a.tail}-${i + 1}`,
        airlineId: a.airlineId,
        tail: a.tail,
        system,
        location,
        description,
        severity,
        reportedMinutesAgo: 20 + Math.floor(rand() * 4000),
        status: severity === 'deferrable' && rand() > 0.5 ? 'deferred' : 'open',
      });
    }
  }
  return out;
}

export const cabinFaults: CabinFault[] = buildFaults();

/* ---------- Load plans ---------- */

const extensionFor: Record<ContentType, string> = {
  Movie: 'mp4',
  'TV series': 'pkg',
  Audio: 'aud',
  'Destination guide': 'htm',
  'Portal page': 'htm',
};

const languageSets = [['EN', 'ES', 'PT'], ['EN', 'FR'], ['EN', 'ES'], ['EN'], ['EN', 'PT'], ['EN', 'ES', 'FR', 'PT']];

/** Builds one aircraft's load plan for the in-progress content cycle, consistent with its deployment target state. */
export function loadPlanFor(tail: string, deploymentList: Deployment[] = deployments): AircraftLoadPlan | undefined {
  const aircraft = fleet.find((a) => a.tail === tail);
  if (!aircraft) return undefined;
  const cycle = deploymentList.find((d) => d.airlineId === aircraft.airlineId && d.status === 'in_progress');
  const state = cycle?.targets.find((t) => t.tail === tail)?.state ?? 'pending';
  const rand = seeded(tail.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0));
  const items = content.filter((c) => c.airlineId === aircraft.airlineId).slice(0, 12);
  const loadedCount = state === 'complete' ? items.length : state === 'pending' ? 0 : 2 + Math.floor(rand() * (items.length - 4));

  const planItems: LoadPlanItem[] = items.map((c, i) => {
    const base: Omit<LoadPlanItem, 'status'> = {
      id: `${tail}-${c.id}`,
      fileName: `${c.title.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '')}.${extensionFor[c.type]}`,
      title: c.title,
      type: c.type,
      languages: pick(rand, languageSets),
      sizeMb: Math.round(c.sizeGb * 1024),
    };
    if (c.status === 'missing_assets') return { ...base, sizeMb: null, status: 'missing_source' };
    if (i < loadedCount) return { ...base, status: 'loaded' };
    if (i === loadedCount && (state === 'in_progress' || state === 'behind')) return { ...base, status: 'transferring', progress: 20 + Math.floor(rand() * 70) };
    if (state === 'failed' && i === loadedCount + 1) return { ...base, status: 'checksum_mismatch' };
    return { ...base, status: 'queued' };
  });

  const total = aircraft.system === 'Converix' ? 4000 : 2000;
  return {
    tail,
    planName: `${cycle?.name ?? 'Content cycle'}`,
    storageTotalGb: total,
    storageFreeGb: Math.round(total * (0.2 + rand() * 0.25)),
    loadWindow: pick(rand, ['Overnight BOS, 23:30–05:00', 'Overnight JFK, 00:15–05:30', 'Turnaround BOS, 45 min']),
    link: weighted(rand, [
      ['Gatelink (Wi-Fi)', 6],
      ['Cellular', 3],
      ['Portable loader', 1],
    ]),
    items: planItems,
  };
}
