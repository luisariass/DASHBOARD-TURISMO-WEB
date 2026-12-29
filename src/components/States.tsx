import React from 'react';
import { MapIcon, TableIcon, CloseIcon } from '@/components/icons';

// Estados de datos reutilizables: carga (skeleton/spinner), vacío y error.
// Diferenciados visualmente entre sí, según skill de conexión-datos-ui.

export function Spinner({ label = 'Cargando datos…' }: { label?: string }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <div className="spinner" />
      <div className="state-text">{label}</div>
    </div>
  );
}

export function EmptyState({
  title = 'Sin información',
  message,
  icon,
  action,
}: {
  title?: string;
  message: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="state">
      <div className="state-icon">{icon ?? <TableIcon size={26} />}</div>
      <div className="state-title">{title}</div>
      <p className="state-text">{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state" role="alert">
      <div className="state-icon error">
        <CloseIcon size={26} />
      </div>
      <div className="state-title">No pudimos cargar los datos</div>
      <p className="state-text">{message}</p>
      {onRetry && (
        <button type="button" className="retry-btn" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  );
}

export function SelectPrompt() {
  return (
    <div className="state">
      <div className="state-icon">
        <MapIcon size={26} />
      </div>
      <div className="state-title">Elige un departamento del Caribe</div>
      <p className="state-text">
        Selecciona un departamento en la parte superior para explorar sus sitios turísticos,
        reseñas y densidad de puntos de interés.
      </p>
    </div>
  );
}

// Skeleton para tarjetas de estadística.
export function StatSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div
      className="stats-grid"
      role="status"
      aria-live="polite"
      aria-label="Cargando estadísticas"
    >
      <span className="sr-only">Cargando estadísticas…</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton skeleton-card" aria-hidden="true" />
      ))}
    </div>
  );
}

// Skeleton para filas de tabla.
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando tabla de datos"
      style={{ padding: '8px 0' }}
    >
      <span className="sr-only">Cargando tabla de datos…</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton skeleton-row" aria-hidden="true" />
      ))}
    </div>
  );
}

// Skeleton acorde al contenedor del mapa mientras cargan coordenadas o municipios.
export function MapSkeleton({ label = 'Cargando mapa…' }: { label?: string }) {
  return (
    <div className="skeleton-map-wrap" role="status" aria-live="polite">
      <div className="skeleton skeleton-map" aria-hidden="true" />
      <span className="skeleton-map-label">{label}</span>
    </div>
  );
}

