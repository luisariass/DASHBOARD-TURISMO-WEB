import React, { useState, useMemo } from 'react';
import { useDepartamentos, useSites, useReviewers, useTips, useGoogleSites } from '@/hooks/useApi';
import { StatsCard } from '@/components/StatsCard';
import { Site, Reviewer, Tip } from '@/types/api';

// Componente genérico para mostrar tablas de datos
function DataTable<T extends Record<string, any>>({
  rows,
  columns
}: {
  rows: T[];
  columns: { key: keyof T | string; label: string, render?: (row: T) => React.ReactNode }[];
}) {
  if (!rows || rows.length === 0) {
    return <div className="muted">Sin datos para mostrar.</div>;
  }
  return (
    <div className="card">
      <table className="table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row) : row[col.key as keyof T]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Loader() {
  return <div className="loader">Cargando...</div>;
}

function ErrorMessage({ message }: { message: string }) {
  return <div className="error">{message}</div>;
}

export default function App() {
  const departamentos = useDepartamentos();
  const [departamento, setDepartamento] = useState<string | undefined>();

  const { data: sitesData, isLoading: loadingSites, isError: errorSites } = useSites(departamento);
  const { data: reviewersData, isLoading: loadingReviewers, isError: errorReviewers } = useReviewers(departamento);
  const { data: tipsData, isLoading: loadingTips, isError: errorTips } = useTips(departamento);
  const { data: googleData, isLoading: loadingGoogle, isError: errorGoogle } = useGoogleSites(departamento);

  const totalSites = sitesData?.total ?? 0;
  const totalReviewers = reviewersData?.total ?? 0;
  const totalTips = tipsData?.total_tips ?? 0;
  
  const googleAvg = useMemo(() => {
    if (!googleData?.sitios || googleData.sitios.length === 0) return 'N/D';
    const sum = googleData.sitios.reduce((acc, s) => acc + (s.puntuacion ?? 0), 0);
    return (sum / googleData.sitios.length).toFixed(2);
  }, [googleData]);

  return (
    <div className="layout">
      <header className="header">
        <div>
          <h1>Dashboard Turístico</h1>
          <p className="muted">Explora sitios, reseñantes y tips por departamento.</p>
        </div>
        <div>
          <label className="muted">Departamento</label>
          <div>
            <select
              value={departamento ?? ''}
              onChange={e => setDepartamento(e.target.value || undefined)}
            >
              <option value="">Seleccione...</option>
              {departamentos.map(dep => (
                <option key={dep} value={dep}>
                  {dep}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {!departamento && <div className="muted">Elige un departamento para comenzar.</div>}

      {departamento && (
        <>
          <section className="section">
            <div className="card-grid">
              <StatsCard label="Sitios Foursquare" value={totalSites} />
              <StatsCard label="Reseñantes" value={totalReviewers} />
              <StatsCard label="Tips" value={totalTips} />
              <StatsCard label="Promedio Google" value={googleAvg} hint="Puntuación" />
            </div>
          </section>

          <section className="section">
            <h3>Sitios (Foursquare)</h3>
            {loadingSites && <Loader />}
            {errorSites && <ErrorMessage message="Error cargando sitios" />}
            {sitesData && (
              <DataTable<Site>
                rows={sitesData.sitios}
                columns={[
                  { key: 'nombre', label: 'Nombre' },
                  { key: 'categoria', label: 'Categoría' },
                  { key: 'rating', label: 'Rating' }
                ]}
              />
            )}
          </section>

          <section className="section">
            <h3>Reseñantes</h3>
            {loadingReviewers && <Loader />}
            {errorReviewers && <ErrorMessage message="Error cargando reseñantes" />}
            {reviewersData && (
              <DataTable<Reviewer>
                rows={reviewersData.reseñantes}
                columns={[
                  { key: 'nombre', label: 'Nombre' },
                  { key: 'municipio', label: 'Municipio' }
                ]}
              />
            )}
          </section>

          <section className="section">
            <h3>Tips</h3>
            {loadingTips && <Loader />}
            {errorTips && <ErrorMessage message="Error cargando tips" />}
            {tipsData && (
              <DataTable<Tip>
                rows={tipsData.tips}
                columns={[
                  { key: 'user_name', label: 'Usuario' },
                  { key: 'municipio', label: 'Municipio' },
                  { 
                    key: 'tip.comment', 
                    label: 'Comentario',
                    render: (row) => row.tip.comment 
                  }
                ]}
              />
            )}
          </section>

          <section className="section">
            <h3>Sitios (Google)</h3>
            {loadingGoogle && <Loader />}
            {errorGoogle && <ErrorMessage message="Error cargando sitios de Google" />}
            {googleData && (
              <DataTable<Site>
                rows={googleData.sitios}
                columns={[
                  { key: 'nombre', label: 'Nombre' },
                  { key: 'puntuacion', label: 'Puntuación' },
                  { key: 'categoria', label: 'Categoría' }
                ]}
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}