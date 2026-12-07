import { useMemo, useState } from 'react';
import { CellStack, DataTable, Page, PageHeader, Panel, SearchInput, Select, StatusTag, Toolbar } from '@/design-system';
import { formatShortDate, formatSize, useContent, type ContentItem, type ContentType } from '@/sdk/converix';
import { QueryView } from '../QueryView';
import { contentStatus } from '../status';

type TypeFilter = 'all' | ContentType;

const TYPES: ContentType[] = ['Movie', 'TV series', 'Audio', 'Destination guide', 'Portal page'];

export function Content() {
  const content = useContent();
  const [search, setSearch] = useState('');
  const [type, setType] = useState<TypeFilter>('all');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (content.data ?? []).filter((c) => (type === 'all' || c.type === type) && (!q || c.title.toLowerCase().includes(q)));
  }, [content.data, search, type]);

  return (
    <Page>
      <PageHeader title="Content" description="Titles, guides and portal pages licensed for this airline, with their licence windows." />
      <Panel flush>
        <Toolbar count={content.data ? `${rows.length} items` : undefined}>
          <SearchInput label="Search content" placeholder="Search titles" value={search} onChange={setSearch} />
          <Select<TypeFilter>
            label="Content type"
            value={type}
            onChange={setType}
            options={[{ value: 'all', label: 'All types' }, ...TYPES.map((t) => ({ value: t, label: t }))]}
          />
        </Toolbar>
        <QueryView query={content}>
          {() => (
            <DataTable<ContentItem>
              rows={rows}
              rowKey={(c) => c.id}
              empty={<p className="gp-empty__title">No content matches these filters</p>}
              columns={[
                { key: 'title', header: 'Title', render: (c) => <CellStack primary={c.title} secondary={c.type} /> },
                { key: 'cycle', header: 'Cycle', render: (c) => c.cycle },
                { key: 'window', header: 'Licence window', render: (c) => `${formatShortDate(c.windowStart)} – ${formatShortDate(c.windowEnd)}` },
                { key: 'languages', header: 'Languages', align: 'right', render: (c) => c.languages },
                { key: 'size', header: 'Size', align: 'right', render: (c) => formatSize(c.sizeGb) },
                { key: 'status', header: 'Status', render: (c) => <StatusTag tone={contentStatus[c.status].tone}>{contentStatus[c.status].label}</StatusTag> },
              ]}
            />
          )}
        </QueryView>
      </Panel>
    </Page>
  );
}
