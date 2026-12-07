import { AttentionList, Button, CellStack, DataTable, FleetStrip, groupCellsBy, Page, PageHeader, Panel, Progress, StatusTag, SummaryStrip } from '@/design-system';
import { formatAgo, formatShortDate, useContent, useConverix, useDeployments, useFleet, type Deployment } from '@/sdk/converix';
import { Link, navigate } from '../router';
import { QueryView } from '../QueryView';
import { deploymentStatus, syncCell, syncCellLabels } from '../status';

export function Overview() {
  const { airline } = useConverix();
  const fleet = useFleet();
  const deployments = useDeployments();
  const content = useContent();

  const aircraft = fleet.data ?? [];
  const synced = aircraft.filter((a) => a.syncStatus === 'synced').length;
  const behind = aircraft.filter((a) => a.syncStatus === 'behind' || a.syncStatus === 'offline');
  const active = (deployments.data ?? []).filter((d) => d.status === 'in_progress' || d.status === 'scheduled' || d.status === 'awaiting_approval');
  const awaiting = active.filter((d) => d.status === 'awaiting_approval');
  const missing = (content.data ?? []).filter((c) => c.status === 'missing_assets' || c.status === 'expiring');

  const attention = [
    ...awaiting.map((d) => ({
      id: d.id,
      tone: 'warn' as const,
      title: `${d.name} is waiting for approval`,
      meta: `${d.approver}, scheduled for ${formatShortDate(d.scheduledFor)}`,
      action: (
        <Button size="sm" onClick={() => navigate(`/deployments/${d.id}`)}>
          Review
        </Button>
      ),
    })),
    ...behind.slice(0, 4).map((a) => ({
      id: a.tail,
      tone: a.syncStatus === 'offline' ? ('critical' as const) : ('warn' as const),
      title: `${a.tail} ${a.syncStatus === 'offline' ? 'has not connected' : 'is behind on the content cycle'}`,
      meta: `${a.type}, last sync ${formatAgo(a.lastSyncMinutesAgo)}`,
    })),
    ...missing.slice(0, 3).map((c) => ({
      id: c.id,
      tone: c.status === 'missing_assets' ? ('critical' as const) : ('warn' as const),
      title: c.status === 'missing_assets' ? `${c.title} is missing assets` : `${c.title} licence ends ${formatShortDate(c.windowEnd)}`,
      meta: `${c.type}, ${c.cycle} cycle`,
    })),
  ].slice(0, 6);

  return (
    <Page>
      <PageHeader
        title={airline ? `${airline.name} overview` : 'Overview'}
        description="Fleet sync, deployments in flight and anything that needs a decision today."
        actions={
          <Button variant="primary" onClick={() => navigate('/deployments')}>
            New deployment
          </Button>
        }
      />

      <SummaryStrip
        items={[
          { label: 'Aircraft', value: aircraft.length || '–', hint: `${synced} synced` },
          { label: 'Behind or offline', value: behind.length, hint: 'Need a sync window' },
          { label: 'Active deployments', value: active.length, hint: `${awaiting.length} awaiting approval` },
          { label: 'Content issues', value: missing.length, hint: 'Missing assets or expiring' },
        ]}
      />

      <div className="gp-grid-2">
        <div className="gp-stack">
          <Panel title="Fleet sync" subtitle="Every aircraft, by its last sync with the ground" actions={<Link to="/fleet">View fleet</Link>}>
            <QueryView query={fleet}>
              {(list) => (
                <FleetStrip
                  groups={groupCellsBy(list, (a) => a.type, (a) => ({ id: a.tail, label: a.tail, state: syncCell[a.syncStatus] }))}
                  labels={syncCellLabels}
                />
              )}
            </QueryView>
          </Panel>

          <Panel title="Active deployments" actions={<Link to="/deployments">All deployments</Link>} flush>
            <QueryView query={deployments}>
              {() => (
                <DataTable<Deployment>
                  rows={active}
                  rowKey={(d) => d.id}
                  onRowClick={(d) => navigate(`/deployments/${d.id}`)}
                  columns={[
                    { key: 'name', header: 'Deployment', render: (d) => <CellStack primary={d.name} secondary={d.kind} /> },
                    { key: 'status', header: 'Status', render: (d) => <StatusTag tone={deploymentStatus[d.status].tone}>{deploymentStatus[d.status].label}</StatusTag> },
                    { key: 'date', header: 'Scheduled', render: (d) => formatShortDate(d.scheduledFor) },
                    {
                      key: 'progress',
                      header: 'Aircraft complete',
                      render: (d) => <Progress value={d.targets.filter((t) => t.state === 'complete').length} max={d.targets.length} />,
                    },
                  ]}
                />
              )}
            </QueryView>
          </Panel>
        </div>

        <Panel title="Needs attention" flush>
          <AttentionList items={attention} />
        </Panel>
      </div>
    </Page>
  );
}
