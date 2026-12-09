import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const icons: Record<string, ReactNode> = {
  home: <><path d="M4 11 12 4l8 7" {...stroke} /><path d="M6 10v9h12v-9" {...stroke} /></>,
  list: <><path d="M5 7h14M5 12h14M5 17h9" {...stroke} /></>,
  repeat: <><path d="M17 3l3 3-3 3" {...stroke} /><path d="M20 6H9a5 5 0 0 0-5 5" {...stroke} /><path d="M7 21l-3-3 3-3" {...stroke} /><path d="M4 18h11a5 5 0 0 0 5-5" {...stroke} /></>,
  wealth: <><rect x="3.5" y="6" width="17" height="13" rx="2.5" {...stroke} /><path d="M3.5 10h17M15.5 14.5h2" {...stroke} /></>,
};

const tabs = [
  { to: '/', label: 'Inicio', icon: 'home', end: true },
  { to: '/movimientos', label: 'Movimientos', icon: 'list', end: false },
  { to: '/suscripciones', label: 'Suscripciones', icon: 'repeat', end: false },
  { to: '/patrimonio', label: 'Patrimonio', icon: 'wealth', end: false },
];

function Tab({ to, label, icon, end }: (typeof tabs)[number]) {
  return (
    <NavLink to={to} end={end} className="tab">
      <svg viewBox="0 0 24 24" className="tab-icon" aria-hidden="true">{icons[icon]}</svg>
      {label}
    </NavLink>
  );
}

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Secciones">
      <Tab {...tabs[0]} />
      <Tab {...tabs[1]} />
      <Link to="/nuevo" className="tab-add" aria-label="Añadir movimiento">+</Link>
      <Tab {...tabs[2]} />
      <Tab {...tabs[3]} />
    </nav>
  );
}
