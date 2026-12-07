import type { ReactNode } from 'react';
import { Select } from '@/design-system';
import { configFromEnv, useConverix } from '@/sdk/converix';
import { coreRoutes } from './routes';
import { icons } from './icons';
import { Link } from './router';

function isActive(pathname: string, path: string) {
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}

/** Which Converix environment the SDK talks to, shown in the sidebar footer like any enterprise tool. */
const environment = configFromEnv().environmentName;

export function Shell({ pathname, children }: { pathname: string; children: ReactNode }) {
  const { airlines, airline, setAirlineId } = useConverix();

  return (
    <div className="gp-shell">
      <aside className="gp-sidebar" aria-label="Main navigation">
        <div className="gp-sidebar__product">
          <span className="gp-sidebar__mark">{icons.mark}</span>
          <span className="gp-sidebar__name">
            <span className="gp-sidebar__org">Panasonic Avionics</span>
            Ground Portal
          </span>
        </div>

        <div className="gp-sidebar__tenant">
          {airline && (
            <Select
              label="Airline"
              value={airline.id}
              onChange={setAirlineId}
              options={airlines.map((a) => ({ value: a.id, label: a.name }))}
            />
          )}
        </div>

        <nav className="gp-sidebar__section">
          <ul className="gp-nav">
            {coreRoutes
              .filter((r) => r.nav)
              .map((r) => (
                <li key={r.path}>
                  <Link to={r.path} className="gp-nav__link" aria-current={isActive(pathname, r.path) ? 'page' : undefined}>
                    {r.nav!.icon}
                    {r.nav!.label}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <div className="gp-sidebar__footer">
          <span className="gp-avatar">JB</span>
          <span className="gp-sidebar__user">
            Jordan Blake
            {environment && <span className="gp-sidebar__env">{environment}</span>}
          </span>
        </div>
      </aside>

      <main className="gp-main">{children}</main>
    </div>
  );
}
