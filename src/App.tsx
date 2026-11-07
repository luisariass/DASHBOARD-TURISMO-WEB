import React, { useState, useMemo } from 'react';
import {
  useDepartamentos,
  useMunicipalities,
  useSites,
  useReviewers,
  useTips,
  useGoogleSites,
  useHeatmapData,
} from '@/hooks/useApi';
import Heatmap from '@/components/Heatmap';
import { Sidebar, NAV_ITEMS, ViewKey } from '@/components/Sidebar';
import { StatCard } from '@/components/StatCard';
import { DataTable, Column } from '@/components/DataTable';
import {
  Spinner,
  SelectPrompt,
  EmptyState,
  StatSkeletonGrid,
} from '@/components/States';
import {
  PinIcon,
  UsersIcon,
  ChatIcon,
  StarIcon,
  MenuIcon,
  GlobeIcon,
  ChevronIcon,
  MapIcon,
  CloseIcon,
} from '@/components/icons';
import { Site, Reviewer, Tip } from '@/types/api';

type DataTab = 'foursquare' | 'google' | 'reviewers' | 'tips';

const DATA_TABS: { key: DataTab; label: string }[] = [
  { key: 'foursquare', label: 'Sitios Foursquare' },
  { key: 'google', label: 'Sitios Google' },
  { key: 'reviewers', label: 'Reseñantes' },
  { key: 'tips', label: 'Tips' },
];

export default function App() {
  const departamentos = useDepartamentos();
  const [departamento, setDepartamento] = useState<string | undefined>();
  const [municipio, setMunicipio] = useState<string | undefined>();

  // Estado de UI del shell
  const [view, setView] = useState<ViewKey>('resumen');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dataTab, setDataTab] = useState<DataTab>('foursquare');

  // Consulta de municipios dependiente del departamento
  const municipalitiesQuery = useMunicipalities(departamento);
  const municipios = municipalitiesQuery.data ?? [];

  // Cambio de departamento reinicia el municipio
  const handleDepartamentoChange = (newDep: string | undefined) => {
    setDepartamento(newDep);
    setMunicipio(undefined);
  };

  // Datos
  const sites = useSites(departamento);
  const reviewers = useReviewers(departamento);
  const tips = useTips(departamento);
  const google = useGoogleSites(departamento);
  const heatmap = useHeatmapData(departamento, municipio);

  const totalSites = sites.data?.total ?? 0;
  const totalReviewers = reviewers.data?.total ?? 0;
  const totalTips = tips.data?.total_tips ?? 0;

  const googleAvg = useMemo(() => {
    const arr = google.data?.sitios;
    if (!arr || arr.length === 0) return 'N/D';
    const sum = arr.reduce((acc, s) => acc + (s.puntuacion ?? 0), 0);
    return (sum / arr.length).toFixed(1);
  }, [google.data]);

  const statsLoading =
    sites.isLoading || reviewers.isLoading || tips.isLoading || google.isLoading;

  const activeNav = NAV_ITEMS.find((n) => n.key === view)!;

  // Columnas de tablas
  const siteColumns: Column<Site>[] = [
    {
      key: 'nombre',
      label: 'Nombre',
      render: (r) => <span className="cell-strong">{r.nombre ?? '—'}</span>,
    },
    {
      key: 'categoria',
      label: 'Categoría',
      render: (r) => <span className="cell-muted">{r.categoria ?? '—'}</span>,
    },
    { key: 'municipio', label: 'Municipio' },
  ];

  const googleColumns: Column<Site>[] = [
    {
      key: 'nombre',
      label: 'Nombre',
      render: (r) => <span className="cell-strong">{r.nombre ?? '—'}</span>,
    },
    {
      key: 'puntuacion',
      label: 'Rating',
      getValue: (r) => String(r.puntuacion ?? ''),
      render: (r) => (
        <span className={`badge ${(r.puntuacion ?? 0) >= 4 ? 'badge-success' : 'badge-warning'}`}>
          <StarIcon size={12} /> {r.puntuacion?.toFixed(1) ?? '—'}
        </span>
      ),
    },
    {
      key: 'categoria',
      label: 'Categoría',
      render: (r) => <span className="cell-muted">{r.categoria ?? '—'}</span>,
    },
  ];

  const reviewerColumns: Column<Reviewer>[] = [
    {
      key: 'user_name',
      label: 'Reseñante',
      render: (r) => <span className="cell-strong">{r.user_name ?? '—'}</span>,
    },
    { key: 'municipio', label: 'Municipio' },
  ];

  const tipColumns: Column<Tip>[] = [
    {
      key: 'user_name',
      label: 'Usuario',
      render: (r) => <span className="cell-strong">{r.user_name ?? '—'}</span>,
    },
    { key: 'municipio', label: 'Municipio' },
    {
      key: 'comment',
      label: 'Comentario',
      getValue: (r) => r.tip?.comment ?? '',
      render: (r) => (
        <span className="cell-truncate cell-muted">{r.tip?.comment ?? '—'}</span>
      ),
    },
  ];

  const renderDataTab = () => {
    switch (dataTab) {
      case 'foursquare':
        return (
          <DataTable<Site>
            rows={sites.data?.sitios ?? []}
            columns={siteColumns}
            isLoading={sites.isLoading}
            isError={sites.isError}
            onRetry={() => sites.refetch()}
            searchPlaceholder="Buscar sitio o municipio…"
            emptyMessage="No hay sitios de Foursquare registrados para este departamento."
          />
        );
      case 'google':
        return (
          <DataTable<Site>
            rows={google.data?.sitios ?? []}
            columns={googleColumns}
            isLoading={google.isLoading}
            isError={google.isError}
            onRetry={() => google.refetch()}
            searchPlaceholder="Buscar sitio o categoría…"
            emptyMessage="No hay sitios de Google registrados para este departamento."
          />
        );
      case 'reviewers':
        return (
          <DataTable<Reviewer>
            rows={reviewers.data?.reseñantes ?? []}
            columns={reviewerColumns}
            isLoading={reviewers.isLoading}
            isError={reviewers.isError}
            onRetry={() => reviewers.refetch()}
            searchPlaceholder="Buscar reseñante o municipio…"
            emptyMessage="No hay reseñantes registrados para este departamento."
          />
        );
      case 'tips':
        return (
          <DataTable<Tip>
            rows={tips.data?.tips ?? []}
            columns={tipColumns}
            isLoading={tips.isLoading}
            isError={tips.isError}
            onRetry={() => tips.refetch()}
            searchPlaceholder="Buscar por usuario o comentario…"
            emptyMessage="No hay tips registrados para este departamento."
          />
        );
    }
  };

  const tabCount = (key: DataTab): number => {
    switch (key) {
      case 'foursquare':
        return sites.data?.sitios?.length ?? 0;
      case 'google':
        return google.data?.sitios?.length ?? 0;
      case 'reviewers':
        return reviewers.data?.reseñantes?.length ?? 0;
      case 'tips':
        return tips.data?.tips?.length ?? 0;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        active={view}
        onChange={setView}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="app-main">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú"
            >
              <MenuIcon />
            </button>
            <div className="topbar-heading">
              <div className="topbar-title">{activeNav.label}</div>
              <div className="topbar-sub">{activeNav.description}</div>
            </div>
          </div>

          <div className="topbar-right">
            {departamento && (
              <span className="live-pill">
                <span className="live-dot" />
                Datos en tiempo real
              </span>
            )}
            <div className="dep-select-wrap">
              <GlobeIcon className="dep-globe" size={16} />
              <select
                className="dep-select"
                value={departamento ?? ''}
                onChange={(e) => handleDepartamentoChange(e.target.value || undefined)}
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

        {/* CONTENIDO PRINCIPAL */}
        <main className="content">
          {!departamento ? (
            <div className="panel view-enter">
              <SelectPrompt />
            </div>
          ) : view === 'resumen' ? (
            <div className="view-enter stack-lg" key="resumen">
              {/* Banner */}
              <div className="banner">
                <span className="banner-eyebrow">
                  <PinIcon size={14} /> Panel del Caribe
                </span>
                <h1 className="banner-title">
                  Estadísticas de <span className="accent">{departamento}</span>
                </h1>
                <p className="banner-sub">
                  Resumen de sitios turísticos, reseñas y puntos de interés a partir de datos de
                  Foursquare y Google Maps.
                </p>
              </div>

              {statsLoading ? (
                <StatSkeletonGrid count={4} />
              ) : (
                <div className="stats-grid">
                  <StatCard
                    icon={<PinIcon size={22} />}
                    value={totalSites.toLocaleString('es-CO')}
                    label="Sitios turísticos"
                    hint="Foursquare"
                  />
                  <StatCard
                    icon={<UsersIcon size={22} />}
                    value={totalReviewers.toLocaleString('es-CO')}
                    label="Reseñantes"
                    hint="Comunidad"
                  />
                  <StatCard
                    icon={<ChatIcon size={22} />}
                    value={totalTips.toLocaleString('es-CO')}
                    label="Reseñas y tips"
                    hint="Opiniones"
                  />
                  <StatCard
                    icon={<StarIcon size={22} />}
                    value={googleAvg}
                    label="Rating promedio Google"
                    hint="Sobre 5.0"
                    variant="accent"
                  />
                </div>
              )}
            </div>
          ) : view === 'mapa' ? (
            <div className="view-enter" key="mapa">
              <div className="panel">
                <div className="panel-header">
                  <div className="panel-header-title">
                    <span className="ph-icon">
                      <MapIcon size={18} />
                    </span>
                    Explorador de sitios — {departamento}
                    {municipio && <span className="active-mun-badge">{municipio}</span>}
                  </div>
                  <span className="badge badge-primary">
                    {heatmap.data?.length ?? 0} sitios con coordenadas
                  </span>
                </div>

                {/* FILTROS CENTRALES: DEPARTAMENTO Y MUNICIPIO */}
                <div className="map-filter-toolbar">
                  <div className="filter-pill-group">
                    <span className="filter-label">
                      <PinIcon size={13} /> Departamento
                    </span>
                    <div className="filter-select-box">
                      <select
                        className="filter-native-select"
                        value={departamento ?? ''}
                        onChange={(e) => handleDepartamentoChange(e.target.value || undefined)}
                        aria-label="Filtrar por departamento"
                      >
                        <option value="">Selecciona departamento…</option>
                        {departamentos.map((dep) => (
                          <option key={dep} value={dep}>
                            {dep}
                          </option>
                        ))}
                      </select>
                      <ChevronIcon size={13} className="filter-chev" />
                    </div>
                  </div>

                  {departamento && (
                    <div className="filter-pill-group">
                      <span className="filter-label">
                        <MapIcon size={13} /> Municipio
                      </span>
                      <div className="filter-select-box">
                        <select
                          className="filter-native-select"
                          value={municipio ?? ''}
                          onChange={(e) => setMunicipio(e.target.value || undefined)}
                          aria-label="Filtrar por municipio"
                          disabled={municipalitiesQuery.isLoading}
                        >
                          <option value="">
                            {municipalitiesQuery.isLoading
                              ? 'Cargando municipios…'
                              : `Todos los municipios (${municipios.length})`}
                          </option>
                          {municipios.map((mun) => (
                            <option key={mun} value={mun}>
                              {mun}
                            </option>
                          ))}
                        </select>
                        <ChevronIcon size={13} className="filter-chev" />
                      </div>
                    </div>
                  )}

                  {municipio && (
                    <button
                      type="button"
                      className="filter-reset-action"
                      onClick={() => setMunicipio(undefined)}
                      title="Restablecer filtro a todo el departamento"
                    >
                      <CloseIcon size={13} /> Ver todo {departamento}
                    </button>
                  )}
                </div>

                <div className="map-frame">
                  {heatmap.isLoading ? (
                    <Spinner label={`Cargando sitios de ${municipio || departamento}…`} />
                  ) : heatmap.data && heatmap.data.length > 0 ? (
                    <Heatmap
                      points={heatmap.data}
                      departamento={departamento}
                      municipio={municipio}
                    />
                  ) : (
                    <EmptyState
                      title="Sin geolocalización"
                      message={`No hay datos de coordenadas para ${municipio ? `${municipio}, ${departamento}` : departamento}.`}
                      icon={<MapIcon size={26} />}
                    />
                  )}
                </div>
                <div className="map-legend">
                  <span>
                    Zona: <strong>{departamento}</strong> {municipio ? `› ${municipio}` : ''}
                  </span>
                  <div className="map-legend-scale">
                    <span>Menor densidad</span>
                    <span className="map-legend-bar" />
                    <span>Mayor densidad</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="view-enter" key="datos">
              <div className="block-header">
                <h2 className="block-title">Datos detallados de {departamento}</h2>
                <p className="block-sub">
                  Explora los registros por fuente. Usa el buscador de cada pestaña para filtrar.
                </p>
              </div>

              {/* Pestañas por fuente/tipo */}
              <div className="tabs" role="tablist" aria-label="Fuentes de datos">
                {DATA_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={dataTab === t.key}
                    className={`tab ${dataTab === t.key ? 'active' : ''}`}
                    onClick={() => setDataTab(t.key)}
                  >
                    {t.label}
                    <span className="tab-count">{tabCount(t.key)}</span>
                  </button>
                ))}
              </div>

              <div className="panel" role="tabpanel">
                {renderDataTab()}
              </div>
            </div>
          )}
        </main>

        {/* FOOTER */}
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
