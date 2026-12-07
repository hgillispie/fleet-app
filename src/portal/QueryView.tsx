import type { ReactNode } from 'react';
import { Button, EmptyState } from '@/design-system';
import type { Query } from '@/sdk/converix';

/** Renders a query's loading and error states, and its data once loaded. Use it around every SDK query. */
export function QueryView<T>({ query, children }: { query: Query<T>; children: (data: T) => ReactNode }) {
  if (query.error) {
    return (
      <EmptyState title="Couldn't load this data">
        <p style={{ margin: '0 0 12px' }}>{query.error.message}</p>
        <Button size="sm" onClick={query.refresh}>
          Try again
        </Button>
      </EmptyState>
    );
  }
  if (query.data === undefined) return <EmptyState title="Loading" />;
  return <>{children(query.data)}</>;
}
