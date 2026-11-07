import React from 'react';
import {
  OverviewIcon,
  MapIcon,
  TableIcon,
  PalmIcon,
  ChevronIcon,
} from '@/components/icons';

export type ViewKey = 'resumen' | 'mapa' | 'datos';

export interface NavItem {
  key: ViewKey;
  label: string;
  description: string;
  icon: React.ReactNode;
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: 'resumen',
    label: 'Resumen',
    description: 'Estadísticas del departamento',
    icon: <OverviewIcon />,
  },
  {
    key: 'mapa',
    label: 'Mapa de densidad',
    description: 'Distribución de sitios por zona',
    icon: <MapIcon />,
  },
  {
    key: 'datos',
    label: 'Datos detallados',
    description: 'Sitios, reseñantes y tips',
    icon: <TableIcon />,
  },
];

interface SidebarProps {
  active: ViewKey;
  onChange: (view: ViewKey) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  active,
  onChange,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (view: ViewKey) => {
    onChange(view);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />}

      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Navegación principal"
      >
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <PalmIcon size={22} />
          </div>
          <div className="sidebar-brand">
            <span className="sidebar-brand-title">Turismo Caribe</span>
            <span className="sidebar-brand-sub">Panel de análisis</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Secciones</span>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-item ${active === item.key ? 'active' : ''}`}
              onClick={() => handleSelect(item.key)}
              aria-current={active === item.key ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
            >
              <span className="nav-item-icon">{item.icon}</span>
              <span className="nav-item-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            <ChevronIcon size={18} className="chev" />
            <span className="sidebar-footer-text">Colapsar menú</span>
          </button>
        </div>
      </aside>
    </>
  );
}

