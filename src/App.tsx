import React, { useState, useMemo } from 'react';
import { useDepartamentos, useSites, useReviewers, useTips, useGoogleSites, useHeatmapData } from '@/hooks/useApi';
import Heatmap from '@/components/Heatmap';
import { Site, Reviewer, Tip } from '@/types/api';

// ============================================
// COMPONENTES DE UI
// ============================================

function Loader() {
  return (
    <div className="loader-container">
      <div className="loader-spinner"></div>
      <span>Cargando datos...</span>
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return <div className="error-message">{message}</div>;
}

function EmptyState({ message }: { message: string }) {
  return <div className="empty-state">{message}</div>;
}

// Componente de Tarjeta de Estadística
function StatCard({ 
  icon, 
  value, 
  label, 
  variant = 'primary' 
}: { 
  icon: string; 
  value: string | number; 
  label: string;
  variant?: 'primary' | 'gold';
}) {
  return (
    <div className={`stat-card ${variant === 'gold' ? 'gold' : ''}`}>
      <div className="stat-card-header">
        <div className={`stat-card-icon ${variant === 'gold' ? 'gold' : ''}`}>
          {icon}
        </div>
      </div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">{label}</div>
    </div>
  );
}

// Componente genérico de Tabla
function DataTable<T extends Record<string, any>>({
  title,
  rows,
  columns,
  maxRows = 10
}: {
  title: string;
  rows: T[];
  columns: { key: keyof T | string; label: string; render?: (row: T) => React.ReactNode }[];
  maxRows?: number;
}) {
  if (!rows || rows.length === 0) {
    return (
      <div className="data-card">
        <div className="data-card-header">
          <h3 className="data-card-title">{title}</h3>
        </div>
        <EmptyState message="No hay datos disponibles" />
      </div>
    );
  }

  return (
    <div className="data-card">
      <div className="data-card-header">
        <h3 className="data-card-title">{title} ({rows.length} registros)</h3>
      </div>
      <div className="data-card-body">
        <table className="table">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={String(col.key)}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, maxRows).map((row, idx) => (
              <tr key={idx}>
                {columns.map(col => (
                  <td key={String(col.key)}>
                    {col.render ? col.render(row) : String(row[col.key as keyof T] ?? '-')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function App() {
  const departamentos = useDepartamentos();
  const [departamento, setDepartamento] = useState<string | undefined>();

  // Hooks de datos
  const { data: sitesData, isLoading: loadingSites, isError: errorSites } = useSites(departamento);
  const { data: reviewersData, isLoading: loadingReviewers, isError: errorReviewers } = useReviewers(departamento);
  const { data: tipsData, isLoading: loadingTips, isError: errorTips } = useTips(departamento);
  const { data: googleData, isLoading: loadingGoogle, isError: errorGoogle } = useGoogleSites(departamento);
  const { data: heatmapData, isLoading: loadingHeatmap } = useHeatmapData(departamento);

  // Cálculos
  const totalSites = sitesData?.total ?? 0;
  const totalReviewers = reviewersData?.total ?? 0;
  const totalTips = tipsData?.total_tips ?? 0;

  const googleAvg = useMemo(() => {
    if (!googleData?.sitios || googleData.sitios.length === 0) return 'N/D';
    const sum = googleData.sitios.reduce((acc, s) => acc + (s.puntuacion ?? 0), 0);
    return (sum / googleData.sitios.length).toFixed(1);
  }, [googleData]);

  const isLoading = loadingSites || loadingReviewers || loadingTips || loadingGoogle;

  return (
    <div className="app">
      {/* ============================================
          NAVBAR
          ============================================ */}
      <nav className="navbar">
        <div className="navbar-container">
          <div className="navbar-brand">
            <div className="navbar-logo">🌴</div>
            <div>
              <div className="navbar-title">Turismo Caribe</div>
              <div className="navbar-subtitle">Dashboard de Análisis</div>
            </div>
          </div>
          <div className="navbar-actions">
            <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              Datos en tiempo real
            </span>
          </div>
        </div>
      </nav>

      {/* ============================================
          HERO SECTION
          ============================================ */}
      <section className="hero">
        <div className="hero-content">
          <h1>Explora el Caribe Colombiano</h1>
          <p>
            Analiza sitios turísticos, reseñas y puntos de interés con datos de Foursquare y Google Maps.
            Selecciona un departamento para comenzar.
          </p>
          <div className="select-wrapper">
            <select
              className="select-styled"
              value={departamento ?? ''}
              onChange={e => setDepartamento(e.target.value || undefined)}
            >
              <option value="">🗺️ Selecciona un departamento...</option>
              {departamentos.map(dep => (
                <option key={dep} value={dep}>{dep}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* ============================================
          CONTENIDO PRINCIPAL
          ============================================ */}
      {!departamento ? (
        <section className="section">
          <div className="container">
            <EmptyState message="Selecciona un departamento en el menú superior para ver los datos." />
          </div>
        </section>
      ) : isLoading ? (
        <section className="section">
          <div className="container">
            <Loader />
          </div>
        </section>
      ) : (
        <>
          {/* ============================================
              ESTADÍSTICAS
              ============================================ */}
          <section className="section" style={{ background: 'var(--background-light)' }}>
            <div className="container">
              <div className="section-header">
                <h2 className="section-title">Estadísticas de {departamento}</h2>
                <p className="section-subtitle">Resumen de los datos turísticos disponibles</p>
              </div>
              <div className="stats-grid">
                <StatCard icon="📍" value={totalSites} label="Sitios Foursquare" />
                <StatCard icon="👥" value={totalReviewers} label="Reseñantes Activos" />
                <StatCard icon="💬" value={totalTips} label="Tips y Comentarios" />
                <StatCard icon="⭐" value={googleAvg} label="Rating Google Promedio" variant="gold" />
              </div>
            </div>
          </section>

          {/* ============================================
              MAPA DE CALOR
              ============================================ */}
          <section className="section">
            <div className="container">
              <div className="map-container">
                <div className="map-header">
                  <h3 className="map-title">🗺️ Mapa de Densidad de Sitios</h3>
                  <span className="badge badge-info">
                    {heatmapData?.length ?? 0} puntos
                  </span>
                </div>
                <div className="map-body">
                  {loadingHeatmap ? (
                    <Loader />
                  ) : heatmapData && heatmapData.length > 0 ? (
                    <Heatmap points={heatmapData} />
                  ) : (
                    <EmptyState message="No hay datos de geolocalización para este departamento" />
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* ============================================
              TABLAS DE DATOS
              ============================================ */}
          <section className="section" style={{ background: 'var(--background-light)' }}>
            <div className="container">
              <div className="section-header">
                <h2 className="section-title">Datos Detallados</h2>
                <p className="section-subtitle">Explora los registros de sitios, reseñantes y tips</p>
              </div>

              <div className="grid-2" style={{ marginBottom: '24px' }}>
                {/* Sitios Foursquare */}
                {errorSites ? (
                  <ErrorMessage message="Error al cargar sitios de Foursquare" />
                ) : (
                  <DataTable<Site>
                    title="🏨 Sitios Foursquare"
                    rows={sitesData?.sitios ?? []}
                    columns={[
                      { key: 'nombre', label: 'Nombre' },
                      { key: 'categoria', label: 'Categoría' },
                      { key: 'municipio', label: 'Municipio' },
                    ]}
                  />
                )}

                {/* Sitios Google */}
                {errorGoogle ? (
                  <ErrorMessage message="Error al cargar sitios de Google" />
                ) : (
                  <DataTable<Site>
                    title="🔍 Sitios Google"
                    rows={googleData?.sitios ?? []}
                    columns={[
                      { key: 'nombre', label: 'Nombre' },
                      { 
                        key: 'puntuacion', 
                        label: 'Rating',
                        render: (row) => (
                          <span className={`badge ${(row.puntuacion ?? 0) >= 4 ? 'badge-success' : 'badge-warning'}`}>
                            ⭐ {row.puntuacion?.toFixed(1) ?? '-'}
                          </span>
                        )
                      },
                      { key: 'categoria', label: 'Categoría' },
                    ]}
                  />
                )}
              </div>

              <div className="grid-2">
                {/* Reseñantes */}
                {errorReviewers ? (
                  <ErrorMessage message="Error al cargar reseñantes" />
                ) : (
                  <DataTable<Reviewer>
                    title="👥 Reseñantes"
                    rows={reviewersData?.reseñantes ?? []}
                    columns={[
                      { key: 'nombre', label: 'Nombre' },
                      { key: 'municipio', label: 'Municipio' },
                    ]}
                  />
                )}

                {/* Tips */}
                {errorTips ? (
                  <ErrorMessage message="Error al cargar tips" />
                ) : (
                  <DataTable<Tip>
                    title="💬 Tips Recientes"
                    rows={tipsData?.tips ?? []}
                    columns={[
                      { key: 'user_name', label: 'Usuario' },
                      { key: 'municipio', label: 'Municipio' },
                      { 
                        key: 'tip', 
                        label: 'Comentario',
                        render: (row) => (
                          <span style={{ 
                            maxWidth: '200px', 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis', 
                            whiteSpace: 'nowrap',
                            display: 'block'
                          }}>
                            {row.tip?.comment ?? '-'}
                          </span>
                        )
                      },
                    ]}
                  />
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* ============================================
          FOOTER
          ============================================ */}
      <footer className="footer">
        <div className="footer-container">
          <div className="footer-text">
            © 2025 Dashboard Turístico del Caribe Colombiano. Todos los derechos reservados.
          </div>
          <div className="footer-links">
            <a href="#" className="footer-link">Documentación</a>
            <a href="#" className="footer-link">API</a>
            <a href="#" className="footer-link">Contacto</a>
          </div>
        </div>
      </footer>
    </div>
  );
}