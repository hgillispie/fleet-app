/**
 * Approval queue (PRD: docs/prd/deployment-approvals.md).
 * Deployments awaiting approval, with a details panel to approve or send back each one.
 */
import { useState } from 'react';
import {
  Button,
  CellStack,
  DataTable,
  DescriptionList,
  EmptyState,
  FleetStrip,
  groupCellsBy,
  Notice,
  Panel,
  StatusTag,
  TextArea,
} from '@/design-system';
import { formatDate, formatShortDate, formatSize, useDeploymentReview, useFleet, type Deployment } from '@/sdk/converix';
import { targetCell } from '../../status';

const DUE_SOON_DAYS = 7;

function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Math.round((new Date(`${iso}T12:00:00`).getTime() - today.getTime()) / 86_400_000);
}

function dueLabel(days: number) {
  if (days < 0) return `${Math.abs(days)} days overdue`;
  if (days === 0) return 'Today';
  return days === 1 ? 'In 1 day' : `In ${days} days`;
}

export function ApprovalQueue({ deployments, onChanged }: { deployments: Deployment[]; onChanged: () => void }) {
  const queue = deployments
    .filter((d) => d.status === 'awaiting_approval')
    .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor));
  const [selectedId, setSelectedId] = useState<string | undefined>(queue[0]?.id);
  const [confirmation, setConfirmation] = useState<{ tone: 'ok' | 'warn'; text: string }>();
  const selected = queue.find((d) => d.id === selectedId) ?? queue[0];

  const handleDone = (message: { tone: 'ok' | 'warn'; text: string }) => {
    setConfirmation(message);
    setSelectedId(undefined);
    onChanged();
  };

  return (
    <div className="gp-stack" style={{ padding: 'var(--gp-space-5)' }}>
      {confirmation && (
        <Notice tone={confirmation.tone} onDismiss={() => setConfirmation(undefined)}>
          {confirmation.text}
        </Notice>
      )}

      {queue.length === 0 ? (
        <EmptyState title="No deployments are waiting for approval" />
      ) : (
        <div className="gp-split">
          <div className="gp-panel">
            <DataTable<Deployment>
              rows={queue}
              rowKey={(d) => d.id}
              selectedKey={selected?.id}
              onRowClick={(d) => setSelectedId(d.id)}
              columns={[
                { key: 'name', header: 'Deployment', render: (d) => <CellStack primary={d.name} secondary={`${d.kind}, requested by ${d.createdBy}`} /> },
                {
                  key: 'when',
                  header: 'Scheduled',
                  render: (d) => {
                    const days = daysUntil(d.scheduledFor);
                    return (
                      <CellStack
                        primary={formatShortDate(d.scheduledFor)}
                        secondary={days <= DUE_SOON_DAYS ? <StatusTag tone="warn">Due soon, {dueLabel(days).toLowerCase()}</StatusTag> : dueLabel(days)}
                      />
                    );
                  },
                },
                { key: 'aircraft', header: 'Aircraft', align: 'right', render: (d) => d.targets.length },
                { key: 'size', header: 'Size', align: 'right', render: (d) => formatSize(d.sizeGb) },
              ]}
            />
          </div>

          {selected && <ApprovalDetails key={selected.id} deployment={selected} onDone={handleDone} />}
        </div>
      )}
    </div>
  );
}

function ApprovalDetails({ deployment: d, onDone }: {
  deployment: Deployment;
  onDone: (message: { tone: 'ok' | 'warn'; text: string }) => void;
}) {
  const fleet = useFleet();
  const review = useDeploymentReview();
  const [mode, setMode] = useState<'review' | 'changes'>('review');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const run = async (action: () => Promise<unknown>, message: { tone: 'ok' | 'warn'; text: string }) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      onDone(message);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <aside className="gp-sidepanel">
      <Panel title={d.name} subtitle={d.kind}>
        <div className="gp-stack">
          {d.notes && <p style={{ margin: 0 }}>{d.notes}</p>}

          <DescriptionList
            items={[
              { term: 'Scheduled', value: formatDate(d.scheduledFor) },
              { term: 'Package', value: `${formatSize(d.sizeGb)}, ${d.itemCount} ${d.itemCount === 1 ? 'item' : 'items'}` },
              { term: 'Requested by', value: d.createdBy },
              { term: 'Approver', value: d.approver ?? '–' },
            ]}
          />

          <div className="gp-stack" style={{ gap: 'var(--gp-space-2)' }}>
            <span className="gp-field-label">Target aircraft ({d.targets.length})</span>
            <FleetStrip
              groups={groupCellsBy(
                d.targets,
                (t) => fleet.data?.find((a) => a.tail === t.tail)?.type ?? 'Aircraft',
                (t) => ({ id: t.tail, label: t.tail, state: targetCell[t.state] }),
              )}
              labels={{ pending: 'Waiting to deploy' }}
            />
          </div>

          {error && <Notice tone="critical">{error}</Notice>}

          {mode === 'review' ? (
            <div className="gp-actions">
              <Button variant="primary" disabled={busy} onClick={() => run(() => review.approve(d.id), { tone: 'ok', text: `Approved: ${d.name}` })}>
                Approve
              </Button>
              <Button variant="secondary" disabled={busy} onClick={() => setMode('changes')}>
                Request changes
              </Button>
            </div>
          ) : (
            <div className="gp-stack" style={{ gap: 'var(--gp-space-3)' }}>
              <TextArea label="What needs to change" placeholder="For example: hold the 737 MAX 8 aircraft until the January maintenance check" value={reason} onChange={setReason} />
              <div className="gp-actions">
                <Button
                  variant="primary"
                  disabled={busy || reason.trim().length === 0}
                  onClick={() => run(() => review.requestChanges(d.id, reason.trim()), { tone: 'warn', text: `Changes requested: ${d.name}` })}
                >
                  Send request
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => setMode('review')}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </Panel>
    </aside>
  );
}
