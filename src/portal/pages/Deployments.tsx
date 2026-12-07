import { useMemo, useState } from 'react';
import { Button, CellStack, DataTable, Page, PageHeader, Panel, Progress, StatusTag, Tabs } from '@/design-system';
import { formatShortDate, formatSize, useDeployments, type Deployment } from '@/sdk/converix';
import { navigate } from '../router';
import { QueryView } from '../QueryView';
import { deploymentStatus } from '../status';
import { ApprovalQueue } from './deployments/ApprovalQueue';

type View = 'approvals' | 'active' | 'completed' | 'drafts';

const inView: Record<Exclude<View, 'approvals'>, (d: Deployment) => boolean> = {
  active: (d) => ['awaiting_approval', 'scheduled', 'in_progress', 'failed'].includes(d.status),
  completed: (d) => d.status === 'completed',
  drafts: (d) => d.status === 'draft',
};

export function Deployments() {
  const deployments = useDeployments();
  const [view, setView] = useState<View>('active');
  const all = deployments.data ?? [];
  const rows = useMemo(() => (view === 'approvals' ? [] : all.filter(inView[view])), [all, view]);

  return (
    <Page>
      <PageHeader
        title="Deployments"
        description="Content cycles, portal updates and software sent to the fleet, from approval to the last aircraft."
        actions={<Button variant="primary">New deployment</Button>}
      />
      <Panel flush>
        <Tabs<View>
          label="Deployment views"
          value={view}
          onChange={setView}
          tabs={[
            { value: 'active', label: 'Active', count: all.filter(inView.active).length },
            { value: 'approvals', label: 'Approvals', count: all.filter((d) => d.status === 'awaiting_approval').length },
            { value: 'completed', label: 'Completed', count: all.filter(inView.completed).length },
            { value: 'drafts', label: 'Drafts', count: all.filter(inView.drafts).length },
          ]}
        />
        <QueryView query={deployments}>
          {(list) =>
            view === 'approvals' ? (
              <ApprovalQueue deployments={list} onChanged={deployments.refresh} />
            ) : (
              <DataTable<Deployment>
                rows={rows}
                rowKey={(d) => d.id}
                onRowClick={(d) => navigate(`/deployments/${d.id}`)}
                empty={<p className="gp-empty__title">No deployments here</p>}
                columns={[
                  { key: 'name', header: 'Deployment', render: (d) => <CellStack primary={d.name} secondary={`${d.kind}, created by ${d.createdBy}`} /> },
                  { key: 'status', header: 'Status', render: (d) => <StatusTag tone={deploymentStatus[d.status].tone}>{deploymentStatus[d.status].label}</StatusTag> },
                  { key: 'date', header: 'Scheduled', render: (d) => formatShortDate(d.scheduledFor) },
                  { key: 'size', header: 'Size', align: 'right', render: (d) => formatSize(d.sizeGb) },
                  {
                    key: 'progress',
                    header: 'Aircraft complete',
                    render: (d) => <Progress value={d.targets.filter((t) => t.state === 'complete').length} max={d.targets.length} />,
                  },
                ]}
              />
            )
          }
        </QueryView>
      </Panel>
    </Page>
  );
}
