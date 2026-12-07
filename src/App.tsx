import { Button, EmptyState, Page } from '@/design-system';
import { coreRoutes } from '@/portal/routes';
import { matchPath, navigate, usePathname } from '@/portal/router';
import { Shell } from '@/portal/Shell';

function resolve(pathname: string) {
  for (const r of coreRoutes) {
    const params = matchPath(r.path, pathname);
    if (params) return r.render(params);
  }
  return (
    <Page>
      <EmptyState title="This page doesn't exist">
        <Button variant="secondary" onClick={() => navigate('/')}>
          Go to overview
        </Button>
      </EmptyState>
    </Page>
  );
}

export default function App() {
  const pathname = usePathname();
  return <Shell pathname={pathname}>{resolve(pathname)}</Shell>;
}
