import { useMemo, useState } from 'react';
import { CellStack, DataTable, Page, PageHeader, Panel, SearchInput, Select, StatusTag, Toolbar } from '@/design-system';
import { formatAgo, useFleet, type Aircraft, type SyncStatus, type SystemGeneration } from '@/sdk/converix';
import { QueryView } from '../QueryView';
import { syncStatus } from '../status';

type StatusFilter = 'all' | SyncStatus;
type SystemFilter = 'all' | SystemGeneration;

export function Fleet() {
  const fleet = useFleet();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [system, setSystem] = useState<SystemFilter>('all');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (fleet.data ?? []).filter(
      (a) =>
        (status === 'all' || a.syncStatus === status) &&
        (system === 'all' || a.system === system) &&
        (!q || a.tail.toLowerCase().includes(q) || a.type.toLowerCase().includes(q) || a.flightNumber?.toLowerCase().includes(q)),
    );
  }, [fleet.data, search, status, system]);

  return (
    <Page>
      <PageHeader title="Fleet" description="Each aircraft's cabin system, software and how current its content is." />
      <Panel flush>
        <Toolbar count={fleet.data ? `${rows.length} of ${fleet.data.length} aircraft` : undefined}>
          <SearchInput label="Search fleet" placeholder="Search tail, type or flight" value={search} onChange={setSearch} />
          <Select<StatusFilter>
            label="Sync status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All sync statuses' },
              { value: 'synced', label: 'Synced' },
              { value: 'syncing', label: 'Syncing' },
              { value: 'behind', label: 'Behind' },
              { value: 'offline', label: 'Offline' },
            ]}
          />
          <Select<SystemFilter>
            label="Cabin system"
            value={system}
            onChange={setSystem}
            options={[
              { value: 'all', label: 'All systems' },
              { value: 'Gen 3', label: 'Gen 3' },
              { value: 'Gen 4', label: 'Gen 4' },
              { value: 'Converix', label: 'Converix' },
            ]}
          />
        </Toolbar>
        <QueryView query={fleet}>
          {() => (
            <DataTable<Aircraft>
              rows={rows}
              rowKey={(a) => a.tail}
              empty={<p className="gp-empty__title">No aircraft match these filters</p>}
              columns={[
                { key: 'tail', header: 'Tail', render: (a) => <CellStack primary={<span className="gp-num">{a.tail}</span>} secondary={a.type} /> },
                { key: 'system', header: 'Cabin system', render: (a) => <CellStack primary={a.system} secondary={`Software ${a.softwareVersion}`} /> },
                { key: 'cycle', header: 'Content cycle', render: (a) => a.contentCycle },
                { key: 'flight', header: 'In service', render: (a) => a.flightNumber ?? <span className="gp-cell-secondary">Not scheduled</span> },
                { key: 'faults', header: 'Open cabin faults', align: 'right', render: (a) => a.openCabinFaults || '–' },
                { key: 'sync', header: 'Last sync', render: (a) => formatAgo(a.lastSyncMinutesAgo) },
                { key: 'status', header: 'Status', render: (a) => <StatusTag tone={syncStatus[a.syncStatus].tone}>{syncStatus[a.syncStatus].label}</StatusTag> },
              ]}
            />
          )}
        </QueryView>
      </Panel>
    </Page>
  );
}
