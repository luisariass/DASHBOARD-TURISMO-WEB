import React, { useMemo } from 'react';
import { useMunicipalities, useHeatmapData } from '@/hooks/useApi';
import { slugToMunicipality } from '@/utils/slugs';
import Heatmap from '@/components/Heatmap';
import {
  EmptyState,
  ErrorState,
  MapSkeleton,
} from '@/components/States';
import {
  MapIcon,
  ChevronIcon,
  CloseIcon,
} from '@/components/icons';

interface MapaPageProps {
  departamento: string;
  municipioSlug?: string;
  onMunicipioChange: (municipio: string | undefined) => void;
}

/**
 * Vista de mapa de densidad y marcadores por departamento o municipio.
 * Resuelve el slug de municipio antes de consultar el heatmap para evitar
 * peticiones innecesarias al cargar /:departamento/:municipio directamente.
 */
export function MapaPage({
  departamento,
  municipioSlug,
  onMunicipioChange,
}: MapaPageProps) {
  const municipalitiesQuery = useMunicipalities(departamento);
  const municipios = municipalitiesQuery.data ?? [];

  const municipio = useMemo(
    () => slugToMunicipality(municipioSlug, municipios),
    [municipioSlug, municipios],
  );

  const awaitingMunicipality =
    Boolean(municipioSlug) && municipalitiesQuery.isLoading;
  const municipalityError =
    Boolean(municipioSlug) && municipalitiesQuery.isError;
  const invalidMunicipality =
    Boolean(municipioSlug) && municipalitiesQuery.isSuccess && !municipio;

  const heatmapDep = municipioSlug && !municipio ? undefined : departamento;
  const heatmap = useHeatmapData(heatmapDep, municipio);

  const showCountBadge =
    !awaitingMunicipality &&
    !municipalityError &&
    !invalidMunicipality &&
    !heatmap.isLoading &&
    !heatmap.isError;

  const pointsCount = heatmap.data?.length ?? 0;

  return (
    <div className="view-enter" key={`mapa-${departamento}`}>
      <div className="panel">
        <div className="panel-header">
          <h1 className="panel-header-title">
            <span className="ph-icon" aria-hidden="true">
              <MapIcon size={18} />
            </span>
            Explorador de sitios — {departamento}
            {municipio && <span className="active-mun-badge">{municipio}</span>}
          </h1>
          <span className="badge badge-primary">
            {showCountBadge
              ? `${pointsCount} ${pointsCount === 1 ? 'sitio' : 'sitios'} con coordenadas`
              : '—'}
          </span>
        </div>

        {/* Filtro de municipio (el departamento se selecciona desde la barra superior) */}
        <div className="map-filter-toolbar">
          <div className="filter-pill-group">
            <label htmlFor="municipio-filter" className="filter-label">
              <MapIcon size={13} /> Municipio
            </label>
            <div className="filter-select-box">
              <select
                id="municipio-filter"
                className="filter-native-select"
                value={municipio ?? ''}
                onChange={(e) => onMunicipioChange(e.target.value || undefined)}
                disabled={municipalitiesQuery.isLoading || municipalitiesQuery.isError}
              >
                <option value="">
                  {municipalitiesQuery.isLoading
                    ? 'Cargando municipios…'
                    : municipalitiesQuery.isError
                      ? 'Municipios no disponibles'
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

          {municipio && (
            <button
              type="button"
              className="filter-reset-action"
              onClick={() => onMunicipioChange(undefined)}
              title="Restablecer filtro a todo el departamento"
            >
              <CloseIcon size={13} /> Ver todo {departamento}
            </button>
          )}
        </div>

        <div className="map-frame">
          {awaitingMunicipality ? (
            <MapSkeleton label="Cargando municipios…" />
          ) : municipalityError ? (
            <ErrorState
              message="No pudimos verificar el municipio solicitado. Revisa tu conexión e inténtalo de nuevo."
              onRetry={() => municipalitiesQuery.refetch()}
            />
          ) : invalidMunicipality ? (
            <EmptyState
              title="Municipio no encontrado"
              message={`No encontramos el municipio «${municipioSlug}» en ${departamento}. Selecciona otro municipio o explora todo el departamento.`}
              icon={<MapIcon size={26} />}
              action={
                <button
                  type="button"
                  className="retry-btn"
                  onClick={() => onMunicipioChange(undefined)}
                >
                  Ver todo {departamento}
                </button>
              }
            />
          ) : heatmap.isError ? (
            <ErrorState
              message="No pudimos cargar los sitios geolocalizados. Revisa tu conexión e inténtalo de nuevo."
              onRetry={() => heatmap.refetch()}
            />
          ) : heatmap.isLoading ? (
            <MapSkeleton label={`Cargando sitios de ${municipio || departamento}…`} />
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
            <span className="map-legend-bar" aria-hidden="true" />
            <span>Mayor densidad</span>
          </div>
        </div>

        {/* Alternativa tabular nativa accesible para explorar sitios sin depender del mapa visual */}
        {showCountBadge && heatmap.data && heatmap.data.length > 0 && (
          <details className="map-a11y-list">
            <summary className="map-a11y-summary">
              Ver listado accesible de sitios ({heatmap.data.length})
            </summary>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Sitio</th>
                    <th>Categoría</th>
                    <th>Calificación</th>
                    <th>Coordenadas</th>
                  </tr>
                </thead>
                <tbody>
                  {heatmap.data.map((p, idx) => (
                    <tr key={p._id ?? `${p.latitude}-${p.longitude}-${idx}`}>
                      <td className="cell-strong">{p.nombre || 'Sitio turístico'}</td>
                      <td className="cell-muted">{p.categoria || '—'}</td>
                      <td>
                        {typeof p.puntuacion === 'number'
                          ? `${p.puntuacion.toFixed(1)}/10`
                          : '—'}
                      </td>
                      <td className="cell-muted">
                        {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
