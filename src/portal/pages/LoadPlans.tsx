/**
 * Load plans: what each aircraft is receiving in the current content cycle.
 * Rebuilt from the legacy Content Load Manager 2.4 desktop tool (docs/legacy/content-load-manager.png):
 * the aircraft tree becomes a grouped list, the "Aircraft" group box a details panel,
 * and the media grid a table with status tags. Toolbar actions keep their names.
 */
import { useMemo, useState } from 'react';
import {
  Button,
  CellStack,
  DataTable,
  DescriptionList,
  EmptyState,
  Page,
  PageHeader,
  Panel,
  Progress,
  SearchInput,
  SelectList,
  StatusTag,
  SummaryStrip,
  Toolbar,
} from '@/design-system';
import { formatAgo, formatSize, useContent, useDeployments, useFleet, useLoadPlan, type Aircraft, type LoadPlanItem } from '@/sdk/converix';
import { QueryView } from '../QueryView';
import { loadItemStatus, targetState } from '../status';

export function LoadPlans() {
  const fleet = useFleet();
  const deployments = useDeployments();
  const content = useContent();
  const [search, setSearch] = useState('');
  const [selectedTail, setSelectedTail] = useState<string>();

  const cycle = deployments.data?.find((d) => d.status === 'in_progress' && d.kind === 'Content cycle');
  const stateOf = (tail: string) => cycle?.targets.find((t) => t.tail === tail)?.state ?? 'pending';

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byType = new Map<string, Aircraft[]>();
    for (const a of fleet.data ?? []) {
      if (q && !a.tail.toLowerCase().includes(q)) continue;
      byType.set(a.type, [...(byType.get(a.type) ?? []), a]);
    }
    return [...byType.entries()].map(([type, list]) => ({
      label: type,
      items: list.map((a) => {
        const s = targetState[stateOf(a.tail)];
        return { id: a.tail, label: a.tail, meta: `${a.system}, synced ${formatAgo(a.lastSyncMinutesAgo)}`, trailing: <StatusTag tone={s.tone}>{s.label}</StatusTag> };
      }),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fleet.data, search, cycle]);

  const tail = selectedTail ?? fleet.data?.find((a) => stateOf(a.tail) === 'in_progress')?.tail ?? fleet.data?.[0]?.tail;
  const targets = cycle?.targets ?? [];

  return (
    <Page>
      <PageHeader
        title="Load plans"
        description={cycle ? `What each aircraft is receiving in the ${cycle.name}, file by file.` : 'What each aircraft is receiving in the current content cycle, file by file.'}
        actions={
          <>
            <Button variant="secondary">Verify checksums</Button>
            <Button variant="primary">Queue load</Button>
          </>
        }
      />

      <SummaryStrip
        items={[
          { label: 'Aircraft in plan', value: targets.length || '–' },
          { label: 'Loaded', value: targets.filter((t) => t.state === 'complete').length },
          { label: 'Loading now', value: targets.filter((t) => t.state === 'in_progress').length },
          { label: 'Missing source files', value: (content.data ?? []).filter((c) => c.status === 'missing_assets').length, hint: 'Blocks a complete load' },
        ]}
      />

      <div className="gp-split gp-split--list">
        <Panel title="Aircraft" flush>
          <Toolbar>
            <SearchInput label="Find aircraft" placeholder="Find tail" value={search} onChange={setSearch} />
          </Toolbar>
          <QueryView query={fleet}>
            {() =>
              groups.length === 0 ? (
                <EmptyState title="No aircraft match" />
              ) : (
                <SelectList label="Aircraft" groups={groups} selectedId={tail} onSelect={setSelectedTail} />
              )
            }
          </QueryView>
        </Panel>

        {tail && <AircraftLoad key={tail} tail={tail} aircraft={fleet.data?.find((a) => a.tail === tail)} />}
      </div>
    </Page>
  );
}

function AircraftLoad({ tail, aircraft }: { tail: string; aircraft?: Aircraft }) {
  const plan = useLoadPlan(tail);

  return (
    <QueryView query={plan}>
      {(p) =>
        !p ? (
          <Panel>
            <EmptyState title={`No load plan for ${tail}`} />
          </Panel>
        ) : (
          <div className="gp-stack">
            <Panel title={tail} subtitle={aircraft ? `${aircraft.type}, ${aircraft.system}, software ${aircraft.softwareVersion}` : undefined}>
              <div className="gp-stack">
                <DescriptionList
                  items={[
                    { term: 'Storage free', value: `${formatSize(p.storageFreeGb)} of ${formatSize(p.storageTotalGb)}` },
                    { term: 'Last sync', value: aircraft ? formatAgo(aircraft.lastSyncMinutesAgo) : '–' },
                    { term: 'Load window', value: p.loadWindow },
                    { term: 'Link', value: p.link },
                  ]}
                />
                <TransferProgress items={p.items} />
              </div>
            </Panel>

            <Panel
              title="Files"
              subtitle={p.planName}
              actions={
                p.items.some((i) => i.status === 'checksum_mismatch' || i.status === 'missing_source') ? (
                  <Button size="sm" variant="secondary">
                    Retry failed files
                  </Button>
                ) : undefined
              }
              flush
            >
              <DataTable<LoadPlanItem>
                rows={p.items}
                rowKey={(i) => i.id}
                columns={[
                  { key: 'file', header: 'File', render: (i) => <CellStack primary={i.title} secondary={i.fileName} /> },
                  { key: 'type', header: 'Type', render: (i) => i.type },
                  { key: 'lang', header: 'Languages', render: (i) => i.languages.join(', ') },
                  { key: 'size', header: 'Size', align: 'right', render: (i) => (i.sizeMb === null ? '–' : formatSize(i.sizeMb / 1024)) },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (i) => (
                      <StatusTag tone={loadItemStatus[i.status].tone}>
                        {loadItemStatus[i.status].label}
                        {i.status === 'transferring' && i.progress !== undefined ? ` ${i.progress}%` : ''}
                      </StatusTag>
                    ),
                  },
                ]}
              />
            </Panel>
          </div>
        )
      }
    </QueryView>
  );
}

function TransferProgress({ items }: { items: LoadPlanItem[] }) {
  const totalMb = items.reduce((s, i) => s + (i.sizeMb ?? 0), 0);
  const doneMb = items.reduce(
    (s, i) => s + (i.status === 'loaded' ? (i.sizeMb ?? 0) : i.status === 'transferring' ? ((i.sizeMb ?? 0) * (i.progress ?? 0)) / 100 : 0),
    0,
  );
  return (
    <div className="gp-stack" style={{ gap: 'var(--gp-space-1)' }}>
      <span className="gp-field-label">Transfer progress</span>
      <Progress value={Math.round(doneMb)} max={Math.round(totalMb)} label={`${formatSize(doneMb / 1024)} of ${formatSize(totalMb / 1024)}`} />
    </div>
  );
}
