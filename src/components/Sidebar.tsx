import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  OverviewIcon,
  MapIcon,
  TableIcon,
  PalmIcon,
  ChevronIcon,
  CloseIcon,
} from '@/components/icons';
import { useFocusTrap } from '@/hooks/useFocusTrap';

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
  active?: ViewKey;
  getHref: (view: ViewKey) => string;
  disabled?: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  active,
  getHref,
  disabled = false,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarRef = useRef<HTMLElement>(null);
  const mobileCloseBtnRef = useRef<HTMLButtonElement>(null);

  // Atrapa foco y permite cerrar con Escape únicamente cuando opera como drawer móvil
  useFocusTrap(mobileOpen, sidebarRef, onCloseMobile, mobileCloseBtnRef);

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        ref={sidebarRef}
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Navegación principal"
        role={mobileOpen ? 'dialog' : undefined}
        aria-modal={mobileOpen ? true : undefined}
      >
        <div className="sidebar-header">
          <Link
            to="/"
            className="sidebar-header-link"
            onClick={onCloseMobile}
            aria-label="Turismo Caribe — Ir al inicio"
          >
            <div className="sidebar-logo">
              <PalmIcon size={22} />
            </div>
            <div className="sidebar-brand">
              <span className="sidebar-brand-title">Turismo Caribe</span>
              <span className="sidebar-brand-sub">Panel de análisis</span>
            </div>
          </Link>
          <button
            ref={mobileCloseBtnRef}
            type="button"
            className="sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Cerrar menú de navegación"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Secciones del panel">
          <span className="sidebar-section-label">Secciones</span>
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            const tooltip = disabled
              ? 'Selecciona un departamento primero'
              : collapsed
                ? item.label
                : item.description;

            return (
              <Link
                key={item.key}
                to={getHref(item.key)}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={(e) => {
                  if (disabled) {
                    e.preventDefault();
                    return;
                  }
                  onCloseMobile();
                }}
                tabIndex={disabled ? -1 : undefined}
                aria-current={isActive ? 'page' : undefined}
                aria-disabled={disabled || undefined}
                aria-label={collapsed ? item.label : undefined}
                title={tooltip}
              >
                <span className="nav-item-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="nav-item-label">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            aria-expanded={!collapsed}
          >
            <ChevronIcon size={18} className="chev" />
            <span className="sidebar-footer-text">Colapsar menú</span>
          </button>
        </div>
      </aside>
    </>
  );
}

