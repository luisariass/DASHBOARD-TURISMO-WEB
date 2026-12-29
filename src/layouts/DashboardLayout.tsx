import React, { useState } from 'react';
import { Sidebar, NAV_ITEMS, ViewKey } from '@/components/Sidebar';
import { MenuIcon, GlobeIcon, ChevronIcon } from '@/components/icons';

interface DashboardLayoutProps {
  activeView?: ViewKey;
  headingTitle?: string;
  headingSub?: string;
  getViewHref: (view: ViewKey) => string;
  navDisabled?: boolean;
  departamento: string | undefined;
  departamentos: string[];
  onDepartamentoChange: (dep: string | undefined) => void;
  children: React.ReactNode;
}

/**
 * Shell compartido de la plataforma: Sidebar colapsable/drawer, Topbar con
 * selector global de departamento, contenedor principal y Footer.
 */
export function DashboardLayout({
  activeView,
  headingTitle,
  headingSub,
  getViewHref,
  navDisabled = false,
  departamento,
  departamentos,
  onDepartamentoChange,
  children,
}: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = activeView
    ? NAV_ITEMS.find((n) => n.key === activeView)
    : undefined;
  const title = headingTitle ?? activeNav?.label ?? 'Turismo Caribe';
  const subtitle =
    headingSub ?? activeNav?.description ?? 'Explora datos turísticos del Caribe colombiano';

  return (
    <div className="app-shell">
      <Sidebar
        active={activeView}
        getHref={getViewHref}
        disabled={navDisabled}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={mobileOpen}
            >
              <MenuIcon />
            </button>
            <div className="topbar-heading">
              <div className="topbar-title">{title}</div>
              <div className="topbar-sub">{subtitle}</div>
            </div>
          </div>

          <div className="topbar-right">
            {departamento && (
              <span className="live-pill">
                <span className="live-dot" aria-hidden="true" />
                Datos en tiempo real
              </span>
            )}
            <div className="dep-select-wrap">
              <GlobeIcon className="dep-globe" size={16} />
              <select
                className="dep-select"
                value={departamento ?? ''}
                onChange={(e) => onDepartamentoChange(e.target.value || undefined)}
                aria-label="Seleccionar departamento"
              >
                <option value="">Seleccionar departamento…</option>
                {departamentos.map((dep) => (
                  <option key={dep} value={dep}>
                    {dep}
                  </option>
                ))}
              </select>
              <ChevronIcon className="dep-chev" size={16} />
            </div>
          </div>
        </header>

        <main className="content">{children}</main>

        <footer className="footer">
          <span>© 2026 Dashboard Turístico del Caribe Colombiano</span>
          <div className="footer-links">
            <a href="#" className="footer-link">Documentación</a>
            <a href="#" className="footer-link">API</a>
            <a href="#" className="footer-link">Contacto</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
