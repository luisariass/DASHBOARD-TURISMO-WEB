import React, { useState } from 'react';
import {
  useSites,
  useReviewers,
  useTips,
  useGoogleSites,
} from '@/hooks/useApi';
import { DataTable, Column } from '@/components/DataTable';
import { StarIcon } from '@/components/icons';
import { Site, Reviewer, Tip } from '@/types/api';

type DataTab = 'foursquare' | 'google' | 'reviewers' | 'tips';

const DATA_TABS: { key: DataTab; label: string }[] = [
  { key: 'foursquare', label: 'Sitios Foursquare' },
  { key: 'google', label: 'Sitios Google' },
  { key: 'reviewers', label: 'Reseñantes' },
  { key: 'tips', label: 'Tips' },
];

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

interface DatosPageProps {
  departamento: string;
}

/**
 * Vista tabular de datos detallados agrupados por fuente (pestañas).
 */
export function DatosPage({ departamento }: DatosPageProps) {
  const [dataTab, setDataTab] = useState<DataTab>('foursquare');

  const sites = useSites(departamento);
  const google = useGoogleSites(departamento);
  const reviewers = useReviewers(departamento);
  const tips = useTips(departamento);

  const tabCount = (key: DataTab): string | number => {
    switch (key) {
      case 'foursquare':
        return sites.isLoading || sites.isError ? '—' : sites.data?.sitios?.length ?? 0;
      case 'google':
        return google.isLoading || google.isError ? '—' : google.data?.sitios?.length ?? 0;
      case 'reviewers':
        return reviewers.isLoading || reviewers.isError ? '—' : reviewers.data?.reseñantes?.length ?? 0;
      case 'tips':
        return tips.isLoading || tips.isError ? '—' : tips.data?.tips?.length ?? 0;
    }
  };

  const renderDataTab = () => {
    const tableKey = `${departamento}-${dataTab}`;

    switch (dataTab) {
      case 'foursquare':
        return (
          <DataTable<Site>
            key={tableKey}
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
            key={tableKey}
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
            key={tableKey}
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
            key={tableKey}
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

  return (
    <div className="view-enter" key={`datos-${departamento}`}>
      <div className="block-header">
        <h1 className="block-title">Datos detallados de {departamento}</h1>
        <p className="block-sub">
          Explora los registros por fuente. Usa el buscador de cada pestaña para filtrar.
        </p>
      </div>

      <div className="tabs" role="tablist" aria-label="Fuentes de datos">
        {DATA_TABS.map((t) => (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={dataTab === t.key}
            aria-controls={`panel-${t.key}`}
            className={`tab ${dataTab === t.key ? 'active' : ''}`}
            onClick={() => setDataTab(t.key)}
          >
            {t.label}
            <span className="tab-count">{tabCount(t.key)}</span>
          </button>
        ))}
      </div>

      <div
        id={`panel-${dataTab}`}
        className="panel"
        role="tabpanel"
        aria-labelledby={`tab-${dataTab}`}
      >
        {renderDataTab()}
      </div>
    </div>
  );
}
