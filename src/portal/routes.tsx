/**
 * Ground-portal pages. Add new pages here; the sidebar reads the `nav` entries.
 */
import type { ReactNode } from 'react';
import { icons } from './icons';
import { Overview } from './pages/Overview';
import { Fleet } from './pages/Fleet';
import { Content } from './pages/Content';
import { Deployments } from './pages/Deployments';
import { DeploymentDetail } from './pages/DeploymentDetail';
import { LoadPlans } from './pages/LoadPlans';

export interface CoreRoute {
  path: string;
  /** Shown in the sidebar when set. */
  nav?: { label: string; icon: ReactNode };
  render: (params: Record<string, string>) => ReactNode;
}

export const coreRoutes: CoreRoute[] = [
  { path: '/', nav: { label: 'Overview', icon: icons.overview }, render: () => <Overview /> },
  { path: '/fleet', nav: { label: 'Fleet', icon: icons.fleet }, render: () => <Fleet /> },
  { path: '/content', nav: { label: 'Content', icon: icons.content }, render: () => <Content /> },
  { path: '/deployments', nav: { label: 'Deployments', icon: icons.deployments }, render: () => <Deployments /> },
  { path: '/deployments/:id', render: (p) => <DeploymentDetail id={p.id} /> },
  { path: '/load-plans', nav: { label: 'Load plans', icon: icons.loadPlans }, render: () => <LoadPlans /> },
];
