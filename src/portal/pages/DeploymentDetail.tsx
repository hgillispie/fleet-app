import { Button, DataTable, DescriptionList, EmptyState, FleetStrip, groupCellsBy, Page, PageHeader, Panel, StatusTag, SummaryStrip } from '@/design-system';
import { formatDate, formatSize, useDeployment, useFleet, type AircraftDeploymentState } from '@/sdk/converix';
import { Link } from '../router';
import { QueryView } from '../QueryView';
import { deploymentStatus, targetCell } from '../status';

const targetLabel: Record<AircraftDeploymentState, string> = {
  complete: 'Complete',
  in_progress: 'Transferring',
  pending: 'Waiting for sync window',
  behind: 'Behind schedule',
  failed: 'Transfer failed',
};

export function DeploymentDetail({ id }: { id: string }) {
  const deployment = useDeployment(id);
  const fleet = useFleet();

  return (
    <QueryView query={deployment}>
      {(d) =>
        !d ? (
          <Page>
            <EmptyState title="This deployment doesn't exist">
              <Link to="/deployments">Back to deployments</Link>
            </EmptyState>
          </Page>
        ) : (
          <Page>
            <PageHeader
              breadcrumb={<Link to="/deployments">Deployments</Link>}
              title={d.name}
              description={d.notes}
              actions={
                d.status === 'awaiting_approval' ? (
                  <Button variant="primary">Approve</Button>
                ) : d.targets.some((t) => t.state === 'failed') ? (
                  <Button variant="secondary">Retry failed aircraft</Button>
                ) : undefined
              }
            />

            <SummaryStrip
              items={[
                { label: 'Status', value: <StatusTag tone={deploymentStatus[d.status].tone}>{deploymentStatus[d.status].label}</StatusTag> },
                { label: 'Scheduled', value: formatDate(d.scheduledFor) },
                { label: 'Package', value: formatSize(d.sizeGb), hint: `${d.itemCount} items` },
                { label: 'Aircraft complete', value: `${d.targets.filter((t) => t.state === 'complete').length} of ${d.targets.length}` },
              ]}
            />

            <Panel title="Fleet progress" subtitle="One cell per target aircraft, by aircraft type">
              <FleetStrip
                groups={groupCellsBy(
                  d.targets,
                  (t) => fleet.data?.find((a) => a.tail === t.tail)?.type ?? 'Aircraft',
                  (t) => ({ id: t.tail, label: t.tail, state: targetCell[t.state] }),
                )}
              />
            </Panel>

            <div className="gp-grid-2">
              <Panel title="Target aircraft" flush>
                <DataTable
                  rows={d.targets.filter((t) => t.state !== 'complete')}
                  rowKey={(t) => t.tail}
                  empty={<p className="gp-empty__title">Every aircraft has this deployment</p>}
                  columns={[
                    { key: 'tail', header: 'Tail', render: (t) => <span className="gp-num gp-cell-primary">{t.tail}</span> },
                    { key: 'type', header: 'Type', render: (t) => fleet.data?.find((a) => a.tail === t.tail)?.type ?? '' },
                    {
                      key: 'state',
                      header: 'State',
                      render: (t) => (
                        <StatusTag tone={t.state === 'failed' ? 'critical' : t.state === 'behind' ? 'warn' : t.state === 'in_progress' ? 'info' : 'neutral'}>
                          {targetLabel[t.state]}
                        </StatusTag>
                      ),
                    },
                  ]}
                />
              </Panel>
              <Panel title="Details">
                <DescriptionList
                  items={[
                    { term: 'Type', value: d.kind },
                    { term: 'Created by', value: d.createdBy },
                    ...(d.approver ? [{ term: 'Approver', value: d.approver }] : []),
                    { term: 'Items', value: d.itemCount },
                  ]}
                />
              </Panel>
            </div>
          </Page>
        )
      }
    </QueryView>
  );
}
