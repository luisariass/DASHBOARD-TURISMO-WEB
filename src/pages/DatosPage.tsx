import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  useSites,
  useReviewers,
  useTips,
  useGoogleSites,
} from '@/hooks/useApi';
import { departmentToSlug, municipalityToSlug } from '@/utils/slugs';
import { DataTable, Column } from '@/components/DataTable';
import { RatingBadge } from '@/components/RatingBadge';
import { DetailDrawer } from '@/components/DetailDrawer';
import { EmptyState, ErrorState } from '@/components/States';
import {
  ArrowRightIcon,
  CalendarIcon,
  ChevronIcon,
  CloseIcon,
  DownloadIcon,
  GridIcon,
  ListIcon,
  SearchIcon,
} from '@/components/icons';
import { ExportColumn } from '@/utils/exportData';
import { ExplorerCharts } from '@/pages/datos/ExplorerCharts';
import { ExportModal } from '@/pages/datos/ExportModal';
import { Site, Reviewer, Tip } from '@/types/api';

type ExplorerTab = 'sitios' | 'opiniones' | 'comunidad';
type SiteSource = 'foursquare' | 'google';
type RatingFilter = 'all' | 'high' | 'mid' | 'rated' | 'unrated';
type TipsViewMode = 'cards' | 'table';

interface UnifiedSite extends Site {
  source: SiteSource;
  /** Calificación normalizada a escala 0–10 para comparar y ordenar entre fuentes. */
  normalizedScore: number | null;
}

interface ReviewerRow extends Reviewer {
  sampleTipCount: number;
}

type SelectedDetail =
  | { kind: 'site'; item: UnifiedSite }
  | { kind: 'tip'; item: Tip }
  | { kind: 'reviewer'; item: ReviewerRow };

const EXPLORER_TABS: { key: ExplorerTab; label: string }[] = [
  { key: 'sitios', label: 'Sitios' },
  { key: 'opiniones', label: 'Opiniones' },
  { key: 'comunidad', label: 'Comunidad' },
];

const TIPS_CARDS_PAGE_SIZE = 12;

function parseTabParam(raw: string | null): ExplorerTab {
  if (raw === 'opiniones' || raw === 'comunidad' || raw === 'sitios') {
    return raw;
  }
  return 'sitios';
}

function normalizeText(value?: string | null): string {
  return (value ?? '').trim().toLowerCase();
}

function formatTipDate(raw?: string): string {
  if (!raw) return 'Sin fecha';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

function buildMapHref(departamento: string, municipio?: string): string {
  const depSlug = departmentToSlug(departamento);
  if (!municipio?.trim()) {
    return `/${depSlug}/mapa`;
  }
  return `/${depSlug}/mapa/${municipalityToSlug(municipio)}`;
}

function SourceBadge({ source }: { source: SiteSource }) {
  return (
    <span className={`source-badge ${source}`}>
      {source === 'google' ? 'Google Maps' : 'Foursquare'}
    </span>
  );
}

function formatSampleMeta(
  filteredCount: number,
  loadedCount: number,
  totalAvailable: number,
  nounPlural: string,
  hasFilters: boolean,
): string {
  const formattedTotal = totalAvailable.toLocaleString('es-CO');
  if (hasFilters) {
    return totalAvailable > loadedCount
      ? `${filteredCount} coincidencias · muestra de ${loadedCount} de ${formattedTotal} ${nounPlural}`
      : `${filteredCount} de ${loadedCount} ${nounPlural}`;
  }
  if (totalAvailable > loadedCount) {
    return `Mostrando muestra de ${loadedCount} de ${formattedTotal} ${nounPlural}`;
  }
  return `${loadedCount} ${nounPlural}`;
}

interface DatosPageProps {
  departamento: string;
}

/**
 * Explorador turístico orientado a entidades del dominio:
 * - Sitios (Foursquare + Google unificados con escala explícita y ordenamiento)
 * - Opiniones / Tips (vista Tarjetas por defecto o Tabla densa)
 * - Comunidad / Reseñantes (cruzados con tips de la muestra cargada)
 *
 * Incluye filtros facetados, paginación, Drawer de detalle completo y enlace
 * directo hacia el mapa de densidad del municipio.
 */
export function DatosPage({ departamento }: DatosPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseTabParam(searchParams.get('tab'));

  // Filtros
  const [search, setSearch] = useState('');
  const [municipioFilter, setMunicipioFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | SiteSource>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');

  // Vista y paginación de tarjetas en Opiniones
  const [tipsView, setTipsView] = useState<TipsViewMode>('cards');
  const [tipsCardPage, setTipsCardPage] = useState(1);

  // Drawer de detalle y exportador
  const [selected, setSelected] = useState<SelectedDetail | null>(null);
  const closeDrawer = useCallback(() => setSelected(null), []);
  const [exportOpen, setExportOpen] = useState(false);
  const closeExport = useCallback(() => setExportOpen(false), []);

  // Reinicia filtros locales al cambiar de departamento
  useEffect(() => {
    setSearch('');
    setMunicipioFilter('');
    setSourceFilter('all');
    setCategoryFilter('');
    setRatingFilter('all');
    setTipsCardPage(1);
    setSelected(null);
    setExportOpen(false);
  }, [departamento]);

  // Al cambiar de pestaña conserva municipioFilter, limpia búsqueda y cierra drawers
  const handleTabChange = (nextTab: ExplorerTab) => {
    setSearch('');
    setTipsCardPage(1);
    setSelected(null);
    setExportOpen(false);
    const next = new URLSearchParams(searchParams);
    if (nextTab === 'sitios') {
      next.delete('tab');
    } else {
      next.set('tab', nextTab);
    }
    setSearchParams(next);
  };

  // Consultas (reutilizan caché de React Query)
  const sitesQuery = useSites(departamento);
  const googleQuery = useGoogleSites(departamento);
  const reviewersQuery = useReviewers(departamento);
  const tipsQuery = useTips(departamento);

  // Datos unificados de Sitios
  const unifiedSites = useMemo<UnifiedSite[]>(() => {
    const foursquareRows: UnifiedSite[] = (sitesQuery.data?.sitios ?? []).map((s) => ({
      ...s,
      source: 'foursquare',
      normalizedScore:
        typeof s.puntuacion === 'number' && Number.isFinite(s.puntuacion)
          ? s.puntuacion
          : null,
    }));

    const googleRows: UnifiedSite[] = (googleQuery.data?.sitios ?? []).map((s) => ({
      ...s,
      source: 'google',
      normalizedScore:
        typeof s.puntuacion === 'number' && Number.isFinite(s.puntuacion)
          ? s.puntuacion * 2
          : null,
    }));

    return [...foursquareRows, ...googleRows];
  }, [sitesQuery.data, googleQuery.data]);

  const rawTips = useMemo(() => tipsQuery.data?.tips ?? [], [tipsQuery.data]);
  const rawReviewers = useMemo(
    () => reviewersQuery.data?.reseñantes ?? [],
    [reviewersQuery.data],
  );

  // Conteo de tips por usuario en la muestra cargada
  const tipsByUser = useMemo(() => {
    const map = new Map<string, Tip[]>();
    for (const t of rawTips) {
      const key = normalizeText(t.user_name);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(t);
      map.set(key, list);
    }
    return map;
  }, [rawTips]);

  const reviewerRows = useMemo<ReviewerRow[]>(() => {
    return rawReviewers.map((r) => ({
      ...r,
      sampleTipCount: tipsByUser.get(normalizeText(r.user_name))?.length ?? 0,
    }));
  }, [rawReviewers, tipsByUser]);

  // Opciones dinámicas de filtros (municipios compartidos entre las 3 vistas)
  const municipalityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of unifiedSites) if (s.municipio?.trim()) set.add(s.municipio.trim());
    for (const t of rawTips) if (t.municipio?.trim()) set.add(t.municipio.trim());
    for (const r of rawReviewers) if (r.municipio?.trim()) set.add(r.municipio.trim());
    return [...set].sort((a, b) => a.localeCompare(b, 'es'));
  }, [unifiedSites, rawTips, rawReviewers]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of unifiedSites) if (s.categoria?.trim()) set.add(s.categoria.trim());
    return [...set].sort((a, b) => a.localeCompare(b, 'es'));
  }, [unifiedSites]);

  // Aplicación de filtros
  const queryNorm = normalizeText(search);

  const filteredSites = useMemo(() => {
    return unifiedSites.filter((s) => {
      if (sourceFilter !== 'all' && s.source !== sourceFilter) return false;
      if (municipioFilter && normalizeText(s.municipio) !== normalizeText(municipioFilter)) {
        return false;
      }
      if (categoryFilter && normalizeText(s.categoria) !== normalizeText(categoryFilter)) {
        return false;
      }
      if (ratingFilter === 'high' && (s.normalizedScore === null || s.normalizedScore < 8)) {
        return false;
      }
      if (ratingFilter === 'mid' && (s.normalizedScore === null || s.normalizedScore < 6)) {
        return false;
      }
      if (ratingFilter === 'rated' && s.normalizedScore === null) return false;
      if (ratingFilter === 'unrated' && s.normalizedScore !== null) return false;
      if (queryNorm) {
        const hay = `${s.nombre ?? ''} ${s.categoria ?? ''} ${s.municipio ?? ''}`.toLowerCase();
        if (!hay.includes(queryNorm)) return false;
      }
      return true;
    });
  }, [unifiedSites, sourceFilter, municipioFilter, categoryFilter, ratingFilter, queryNorm]);

  const filteredTips = useMemo(() => {
    return rawTips.filter((t) => {
      if (municipioFilter && normalizeText(t.municipio) !== normalizeText(municipioFilter)) {
        return false;
      }
      if (queryNorm) {
        const hay =
          `${t.tip?.reviewed_place ?? ''} ${t.tip?.reviewed_category ?? ''} ${t.tip?.comment ?? ''} ${t.user_name ?? ''} ${t.municipio ?? ''}`.toLowerCase();
        if (!hay.includes(queryNorm)) return false;
      }
      return true;
    });
  }, [rawTips, municipioFilter, queryNorm]);

  const filteredReviewers = useMemo(() => {
    return reviewerRows.filter((r) => {
      if (municipioFilter && normalizeText(r.municipio) !== normalizeText(municipioFilter)) {
        return false;
      }
      if (queryNorm) {
        const hay = `${r.user_name ?? ''} ${r.municipio ?? ''}`.toLowerCase();
        if (!hay.includes(queryNorm)) return false;
      }
      return true;
    });
  }, [reviewerRows, municipioFilter, queryNorm]);

  // Reset de página de tarjetas al cambiar filtros
  useEffect(() => {
    setTipsCardPage(1);
  }, [search, municipioFilter]);

  const hasSitiosFilters =
    Boolean(search.trim()) ||
    Boolean(municipioFilter) ||
    sourceFilter !== 'all' ||
    Boolean(categoryFilter) ||
    ratingFilter !== 'all';

  const hasSimpleFilters = Boolean(search.trim()) || Boolean(municipioFilter);
  const hasActiveFilters = activeTab === 'sitios' ? hasSitiosFilters : hasSimpleFilters;

  const clearFilters = () => {
    setSearch('');
    setMunicipioFilter('');
    if (activeTab === 'sitios') {
      setSourceFilter('all');
      setCategoryFilter('');
      setRatingFilter('all');
    }
    setTipsCardPage(1);
  };

  // Totales reportados por la API (contadores reales de pestañas)
  const sitesLoading = sitesQuery.isLoading || googleQuery.isLoading;
  const sitesAllError = sitesQuery.isError && googleQuery.isError;
  const sitesPartialFailed = [
    sitesQuery.isError && { label: 'Foursquare', refetch: sitesQuery.refetch },
    googleQuery.isError && { label: 'Google Maps', refetch: googleQuery.refetch },
  ].filter(Boolean) as { label: string; refetch: () => void }[];

  const sitesTotalAvailable =
    (sitesQuery.isError ? 0 : sitesQuery.data?.total ?? 0) +
    (googleQuery.isError ? 0 : googleQuery.data?.total ?? 0);

  const tipsTotalAvailable = tipsQuery.data?.total_tips ?? 0;
  const reviewersTotalAvailable = reviewersQuery.data?.total ?? 0;

  const tabCount = (key: ExplorerTab): string => {
    switch (key) {
      case 'sitios':
        if (sitesLoading || sitesAllError) return '—';
        return sitesTotalAvailable.toLocaleString('es-CO');
      case 'opiniones':
        if (tipsQuery.isLoading || tipsQuery.isError) return '—';
        return tipsTotalAvailable.toLocaleString('es-CO');
      case 'comunidad':
        if (reviewersQuery.isLoading || reviewersQuery.isError) return '—';
        return reviewersTotalAvailable.toLocaleString('es-CO');
    }
  };

  // Columnas de tablas
  const siteColumns = useMemo<Column<UnifiedSite>[]>(
    () => [
      {
        key: 'nombre',
        label: 'Sitio',
        sortable: true,
        getValue: (r) => r.nombre ?? '',
        render: (r) => <span className="cell-strong">{r.nombre ?? 'Sin nombre'}</span>,
      },
      {
        key: 'source',
        label: 'Fuente',
        sortable: true,
        getValue: (r) => (r.source === 'google' ? 'Google Maps' : 'Foursquare'),
        render: (r) => <SourceBadge source={r.source} />,
      },
      {
        key: 'puntuacion',
        label: 'Calificación',
        sortable: true,
        sortValue: (r) => r.normalizedScore,
        render: (r) => (
          <RatingBadge
            value={r.puntuacion}
            scale={r.source === 'google' ? 5 : 10}
          />
        ),
      },
      {
        key: 'categoria',
        label: 'Categoría',
        sortable: true,
        getValue: (r) => r.categoria ?? '',
        render: (r) => <span className="cell-muted">{r.categoria ?? '—'}</span>,
      },
      {
        key: 'municipio',
        label: 'Municipio',
        sortable: true,
        getValue: (r) => r.municipio ?? '',
        render: (r) => r.municipio || '—',
      },
    ],
    [],
  );

  const tipColumns = useMemo<Column<Tip>[]>(
    () => [
      {
        key: 'reviewed_place',
        label: 'Lugar reseñado',
        sortable: true,
        getValue: (r) => r.tip?.reviewed_place ?? '',
        render: (r) => (
          <span className="cell-strong">
            {r.tip?.reviewed_place ?? 'Sitio sin especificar'}
          </span>
        ),
      },
      {
        key: 'score',
        label: 'Puntaje',
        sortable: true,
        sortValue: (r) => r.tip?.score,
        render: (r) => <RatingBadge value={r.tip?.score} />,
      },
      {
        key: 'date',
        label: 'Fecha',
        sortable: true,
        sortValue: (r) => {
          if (!r.tip?.date) return null;
          const ts = new Date(r.tip.date).getTime();
          return Number.isNaN(ts) ? r.tip.date : ts;
        },
        render: (r) => <span className="cell-muted">{formatTipDate(r.tip?.date)}</span>,
      },
      {
        key: 'user_name',
        label: 'Autor',
        sortable: true,
        getValue: (r) => r.user_name ?? '',
        render: (r) => r.user_name ?? 'Anónimo',
      },
      {
        key: 'municipio',
        label: 'Municipio',
        sortable: true,
        getValue: (r) => r.municipio ?? '',
        render: (r) => r.municipio || '—',
      },
      {
        key: 'comment',
        label: 'Comentario',
        getValue: (r) => r.tip?.comment ?? '',
        render: (r) => (
          <span className="cell-truncate cell-muted">{r.tip?.comment ?? '—'}</span>
        ),
      },
    ],
    [],
  );

  const reviewerColumns = useMemo<Column<ReviewerRow>[]>(
    () => [
      {
        key: 'user_name',
        label: 'Reseñante',
        sortable: true,
        getValue: (r) => r.user_name ?? '',
        render: (r) => <span className="cell-strong">{r.user_name ?? 'Anónimo'}</span>,
      },
      {
        key: 'municipio',
        label: 'Municipio',
        sortable: true,
        getValue: (r) => r.municipio ?? '',
        render: (r) => r.municipio || '—',
      },
      {
        key: 'sampleTipCount',
        label: 'Tips (muestra)',
        sortable: true,
        sortValue: (r) => r.sampleTipCount,
        render: (r) => (
          <span className="badge badge-neutral">{r.sampleTipCount}</span>
        ),
      },
    ],
    [],
  );

  // Paginación de vista de tarjetas (Opiniones)
  const tipsCardTotalPages = Math.max(1, Math.ceil(filteredTips.length / TIPS_CARDS_PAGE_SIZE));
  const safeTipsCardPage = Math.min(tipsCardPage, tipsCardTotalPages);
  const visibleTipCards = useMemo(() => {
    const start = (safeTipsCardPage - 1) * TIPS_CARDS_PAGE_SIZE;
    return filteredTips.slice(start, start + TIPS_CARDS_PAGE_SIZE);
  }, [filteredTips, safeTipsCardPage]);

  // Contenido de la etiqueta de alcance / muestra
  const metaText = (() => {
    if (activeTab === 'sitios') {
      if (sitesLoading) return 'Cargando sitios…';
      if (sitesAllError) return 'No pudimos cargar los sitios';
      return formatSampleMeta(
        filteredSites.length,
        unifiedSites.length,
        sitesTotalAvailable,
        'sitios',
        hasSitiosFilters,
      );
    }
    if (activeTab === 'opiniones') {
      if (tipsQuery.isLoading) return 'Cargando opiniones…';
      if (tipsQuery.isError) return 'No pudimos cargar las opiniones';
      return formatSampleMeta(
        filteredTips.length,
        rawTips.length,
        tipsTotalAvailable,
        'opiniones',
        hasSimpleFilters,
      );
    }
    if (reviewersQuery.isLoading) return 'Cargando reseñantes…';
    if (reviewersQuery.isError) return 'No pudimos cargar los reseñantes';
    return formatSampleMeta(
      filteredReviewers.length,
      rawReviewers.length,
      reviewersTotalAvailable,
      'reseñantes',
      hasSimpleFilters,
    );
  })();

  const clearButton = hasActiveFilters ? (
    <button type="button" className="explorer-clear-btn" onClick={clearFilters}>
      <CloseIcon size={12} /> Limpiar filtros
    </button>
  ) : undefined;

  // Navegación por teclado WAI-ARIA en tablist (ArrowLeft / ArrowRight / Home / End)
  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const lastIdx = EXPLORER_TABS.length - 1;
    let nextIdx = -1;

    if (e.key === 'ArrowRight') nextIdx = index === lastIdx ? 0 : index + 1;
    else if (e.key === 'ArrowLeft') nextIdx = index === 0 ? lastIdx : index - 1;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = lastIdx;

    if (nextIdx === -1) return;
    e.preventDefault();
    const nextTab = EXPLORER_TABS[nextIdx].key;
    handleTabChange(nextTab);
    document.getElementById(`tab-${nextTab}`)?.focus();
  };

  // Toggle interactivo desde los gráficos superiores
  const handleToggleCategory = (cat: string) => {
    setCategoryFilter((prev) =>
      normalizeText(prev) === normalizeText(cat) ? '' : cat,
    );
  };

  const handleToggleMunicipio = (mun: string) => {
    setMunicipioFilter((prev) =>
      normalizeText(prev) === normalizeText(mun) ? '' : mun,
    );
  };

  const handleSelectAuthor = (author: string) => {
    setSearch((prev) =>
      normalizeText(prev) === normalizeText(author) ? '' : author,
    );
  };

  // Columnas exportables con etiquetas humanas (plantilla-reporte)
  const siteExportColumns = useMemo<ExportColumn<UnifiedSite>[]>(
    () => [
      { key: 'nombre', label: 'Sitio', essential: true, getValue: (r) => r.nombre ?? '' },
      {
        key: 'source',
        label: 'Fuente',
        essential: true,
        getValue: (r) => (r.source === 'google' ? 'Google Maps' : 'Foursquare'),
      },
      {
        key: 'puntuacion',
        label: 'Calificación',
        essential: true,
        getValue: (r) =>
          typeof r.puntuacion === 'number' && Number.isFinite(r.puntuacion)
            ? Number(r.puntuacion.toFixed(1))
            : '',
      },
      {
        key: 'escala',
        label: 'Escala',
        getValue: (r) => (r.source === 'google' ? '5' : '10'),
      },
      {
        key: 'categoria',
        label: 'Categoría',
        essential: true,
        getValue: (r) => r.categoria ?? '',
      },
      {
        key: 'municipio',
        label: 'Municipio',
        essential: true,
        getValue: (r) => r.municipio ?? '',
      },
      {
        key: 'departamento',
        label: 'Departamento',
        getValue: (r) => r.departamento ?? departamento,
      },
      { key: '_id', label: 'Referencia', getValue: (r) => r._id },
    ],
    [departamento],
  );

  const tipExportColumns = useMemo<ExportColumn<Tip>[]>(
    () => [
      {
        key: 'reviewed_place',
        label: 'Lugar reseñado',
        essential: true,
        getValue: (r) => r.tip?.reviewed_place ?? '',
      },
      {
        key: 'reviewed_category',
        label: 'Categoría',
        getValue: (r) => r.tip?.reviewed_category ?? '',
      },
      {
        key: 'score',
        label: 'Puntaje',
        essential: true,
        getValue: (r) =>
          typeof r.tip?.score === 'number' && Number.isFinite(r.tip.score)
            ? Number(r.tip.score.toFixed(1))
            : '',
      },
      {
        key: 'date',
        label: 'Fecha',
        essential: true,
        getValue: (r) => formatTipDate(r.tip?.date),
      },
      {
        key: 'user_name',
        label: 'Autor',
        essential: true,
        getValue: (r) => r.user_name ?? '',
      },
      {
        key: 'municipio',
        label: 'Municipio',
        essential: true,
        getValue: (r) => r.municipio ?? '',
      },
      {
        key: 'comment',
        label: 'Comentario',
        essential: true,
        getValue: (r) => r.tip?.comment ?? '',
      },
    ],
    [],
  );

  const reviewerExportColumns = useMemo<ExportColumn<ReviewerRow>[]>(
    () => [
      {
        key: 'user_name',
        label: 'Reseñante',
        essential: true,
        getValue: (r) => r.user_name ?? '',
      },
      {
        key: 'municipio',
        label: 'Municipio',
        essential: true,
        getValue: (r) => r.municipio ?? '',
      },
      {
        key: 'departamento',
        label: 'Departamento',
        getValue: (r) => r.departamento ?? departamento,
      },
      {
        key: 'sampleTipCount',
        label: 'Tips en muestra',
        essential: true,
        getValue: (r) => r.sampleTipCount,
      },
    ],
    [departamento],
  );

  const activeExportCount =
    activeTab === 'sitios'
      ? filteredSites.length
      : activeTab === 'opiniones'
        ? filteredTips.length
        : filteredReviewers.length;

  const activeChartsLoading =
    activeTab === 'sitios'
      ? sitesLoading
      : activeTab === 'opiniones'
        ? tipsQuery.isLoading
        : reviewersQuery.isLoading;

  const activeChartsError =
    activeTab === 'sitios'
      ? sitesAllError
      : activeTab === 'opiniones'
        ? tipsQuery.isError
        : reviewersQuery.isError;

  const renderTipsCards = () => {
    if (tipsQuery.isError) {
      return (
        <ErrorState
          message="Ocurrió un problema al obtener las opiniones. Revisa tu conexión e inténtalo de nuevo."
          onRetry={() => tipsQuery.refetch()}
        />
      );
    }

    if (tipsQuery.isLoading) {
      return (
        <div className="tips-grid" role="status" aria-live="polite" aria-label="Cargando opiniones">
          <span className="sr-only">Cargando opiniones…</span>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="skeleton skeleton-tip-card" aria-hidden="true" />
          ))}
        </div>
      );
    }

    if (rawTips.length === 0) {
      return (
        <EmptyState
          title="Sin opiniones registradas"
          message={`No hay tips registrados para ${departamento}.`}
        />
      );
    }

    if (filteredTips.length === 0) {
      return (
        <EmptyState
          title="Sin coincidencias"
          message="Ninguna opinión coincide con los filtros aplicados."
          action={clearButton}
        />
      );
    }

    const startIdx = (safeTipsCardPage - 1) * TIPS_CARDS_PAGE_SIZE + 1;
    const endIdx = Math.min(safeTipsCardPage * TIPS_CARDS_PAGE_SIZE, filteredTips.length);

    return (
      <>
        <div className="tips-grid">
          {visibleTipCards.map((t, idx) => (
            <article
              key={`${t.tip?.tip_id ?? idx}-${t.user_name ?? ''}`}
              className="tip-card"
            >
              <div className="tip-card-top">
                <div>
                  <h2 className="tip-card-place">
                    {t.tip?.reviewed_place ?? 'Sitio sin especificar'}
                  </h2>
                  <div className="tip-card-meta">
                    {t.tip?.reviewed_category && (
                      <span className="badge badge-neutral">{t.tip.reviewed_category}</span>
                    )}
                    <span className="tip-card-date">
                      <CalendarIcon size={12} />
                      {formatTipDate(t.tip?.date)}
                    </span>
                  </div>
                </div>
                {typeof t.tip?.score === 'number' && (
                  <RatingBadge value={t.tip.score} />
                )}
              </div>

              <p className="tip-card-comment">
                {t.tip?.comment?.trim() || 'Sin comentario escrito.'}
              </p>

              <div className="tip-card-footer">
                <div>
                  <span className="tip-card-author">{t.user_name ?? 'Anónimo'}</span>
                  {t.municipio ? ` · ${t.municipio}` : ''}
                </div>
                <div className="tip-card-actions">
                  <button
                    type="button"
                    className="inline-link-btn"
                    onClick={() => setSelected({ kind: 'tip', item: t })}
                    aria-label={`Ver detalle de ${t.tip?.reviewed_place ?? 'esta opinión'}`}
                  >
                    Ver detalle
                  </button>
                  {t.municipio && (
                    <Link
                      to={buildMapHref(departamento, t.municipio)}
                      className="inline-link-btn"
                      aria-label={`Ver ${t.municipio} en el mapa`}
                    >
                      Mapa <ArrowRightIcon size={12} />
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {filteredTips.length > TIPS_CARDS_PAGE_SIZE && (
          <nav className="table-pagination" aria-label="Paginación de opiniones">
            <span className="pagination-info">
              Mostrando {startIdx}–{endIdx} de {filteredTips.length}
            </span>
            <div className="pagination-controls">
              <button
                type="button"
                className="pagination-btn"
                onClick={() => setTipsCardPage((p) => Math.max(1, p - 1))}
                disabled={safeTipsCardPage === 1}
                aria-label="Página anterior"
              >
                <ChevronIcon size={14} className="pagination-chev-prev" />
                <span>Anterior</span>
              </button>
              <span className="pagination-page">
                Página {safeTipsCardPage} de {tipsCardTotalPages}
              </span>
              <button
                type="button"
                className="pagination-btn"
                onClick={() => setTipsCardPage((p) => Math.min(tipsCardTotalPages, p + 1))}
                disabled={safeTipsCardPage === tipsCardTotalPages}
                aria-label="Página siguiente"
              >
                <span>Siguiente</span>
                <ChevronIcon size={14} />
              </button>
            </div>
          </nav>
        )}
      </>
    );
  };

  // Renderizado del panel activo
  const renderPanelContent = () => {
    if (activeTab === 'sitios') {
      return (
        <>
          {!sitesLoading && !sitesAllError && sitesPartialFailed.length > 0 && (
            <div className="explorer-alert-wrap">
              <div className="inline-alert" role="alert">
                <span>
                  No pudimos cargar los sitios de{' '}
                  {sitesPartialFailed.map((src) => src.label).join(', ')}. Mostrando la fuente
                  disponible.
                </span>
                <button
                  type="button"
                  className="inline-alert-action"
                  onClick={() => sitesPartialFailed.forEach((src) => src.refetch())}
                >
                  Reintentar
                </button>
              </div>
            </div>
          )}

          <DataTable<UnifiedSite>
            key={`${departamento}-sitios`}
            rows={filteredSites}
            columns={siteColumns}
            getRowKey={(r, idx) => `${r.source}-${r._id || idx}`}
            isLoading={sitesLoading}
            isError={sitesAllError}
            onRetry={() => {
              sitesQuery.refetch();
              googleQuery.refetch();
            }}
            searchable={false}
            emptyTitle={hasSitiosFilters ? 'Sin coincidencias' : 'Sin sitios registrados'}
            emptyMessage={
              hasSitiosFilters
                ? 'Ningún sitio coincide con los filtros seleccionados.'
                : `No hay sitios registrados para ${departamento}.`
            }
            emptyAction={hasSitiosFilters ? clearButton : undefined}
            onRowClick={(row) => setSelected({ kind: 'site', item: row })}
          />
        </>
      );
    }

    if (activeTab === 'opiniones') {
      if (tipsView === 'cards') {
        return renderTipsCards();
      }

      return (
        <DataTable<Tip>
          key={`${departamento}-opiniones`}
          rows={filteredTips}
          columns={tipColumns}
          getRowKey={(r, idx) => `${r.tip?.tip_id ?? idx}-${r.user_name ?? ''}`}
          isLoading={tipsQuery.isLoading}
          isError={tipsQuery.isError}
          onRetry={() => tipsQuery.refetch()}
          searchable={false}
          emptyTitle={hasSimpleFilters ? 'Sin coincidencias' : 'Sin opiniones registradas'}
          emptyMessage={
            hasSimpleFilters
              ? 'Ninguna opinión coincide con los filtros seleccionados.'
              : `No hay tips registrados para ${departamento}.`
          }
          emptyAction={hasSimpleFilters ? clearButton : undefined}
          onRowClick={(row) => setSelected({ kind: 'tip', item: row })}
        />
      );
    }

    return (
      <DataTable<ReviewerRow>
        key={`${departamento}-comunidad`}
        rows={filteredReviewers}
        columns={reviewerColumns}
        getRowKey={(r, idx) => r._id || String(idx)}
        isLoading={reviewersQuery.isLoading}
        isError={reviewersQuery.isError}
        onRetry={() => reviewersQuery.refetch()}
        searchable={false}
        emptyTitle={hasSimpleFilters ? 'Sin coincidencias' : 'Sin reseñantes registrados'}
        emptyMessage={
          hasSimpleFilters
            ? 'Ningún reseñante coincide con los filtros seleccionados.'
            : `No hay reseñantes registrados para ${departamento}.`
        }
        emptyAction={hasSimpleFilters ? clearButton : undefined}
        onRowClick={(row) => setSelected({ kind: 'reviewer', item: row })}
      />
    );
  };

  // Datos y acciones para el Drawer de detalle
  const drawerMeta = useMemo(() => {
    if (!selected) return null;

    if (selected.kind === 'site') {
      const site = selected.item;
      const relatedTips = rawTips.filter((t) => {
        if (site._id && t.tip?.site_id && t.tip.site_id === site._id) return true;
        const placeName = normalizeText(t.tip?.reviewed_place);
        const siteName = normalizeText(site.nombre);
        return Boolean(placeName && siteName && placeName === siteName);
      });

      return {
        eyebrow: `Sitio · ${site.source === 'google' ? 'Google Maps' : 'Foursquare'}`,
        title: site.nombre ?? 'Sitio sin nombre',
        municipio: site.municipio,
        body: (
          <>
            <div className="drawer-badges">
              <SourceBadge source={site.source} />
              <RatingBadge
                value={site.puntuacion}
                scale={site.source === 'google' ? 5 : 10}
              />
            </div>

            <dl className="detail-dl">
              <dt>Categoría</dt>
              <dd>{site.categoria ?? 'Sin categoría'}</dd>
              <dt>Municipio</dt>
              <dd>{site.municipio ?? 'No especificado'}</dd>
              <dt>Departamento</dt>
              <dd>{site.departamento ?? departamento}</dd>
              <dt>Referencia</dt>
              <dd>{site._id}</dd>
            </dl>

            <div>
              <h3 className="detail-section-title">
                Opiniones relacionadas en la muestra ({relatedTips.length})
              </h3>
              {relatedTips.length === 0 ? (
                <p className="state-text">
                  No se encontraron tips vinculados a este sitio en la muestra cargada.
                </p>
              ) : (
                <div className="detail-related-list">
                  {relatedTips.map((t, idx) => (
                    <div key={`${t.tip?.tip_id ?? idx}`} className="detail-related-item">
                      <div className="detail-related-head">
                        <span className="detail-related-author">
                          {t.user_name ?? 'Anónimo'}
                        </span>
                        <span>{formatTipDate(t.tip?.date)}</span>
                      </div>
                      <p>{t.tip?.comment?.trim() || 'Sin comentario escrito.'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ),
      };
    }

    if (selected.kind === 'tip') {
      const tip = selected.item;
      return {
        eyebrow: 'Opinión de visitante',
        title: tip.tip?.reviewed_place ?? 'Sitio sin especificar',
        municipio: tip.municipio,
        body: (
          <>
            <div className="drawer-badges">
              {tip.tip?.reviewed_category && (
                <span className="badge badge-neutral">{tip.tip.reviewed_category}</span>
              )}
              {typeof tip.tip?.score === 'number' && (
                <RatingBadge value={tip.tip.score} />
              )}
            </div>

            <blockquote className="detail-quote">
              {tip.tip?.comment?.trim() || 'Sin comentario escrito.'}
            </blockquote>

            <dl className="detail-dl">
              <dt>Fecha</dt>
              <dd>{formatTipDate(tip.tip?.date)}</dd>
              <dt>Autor</dt>
              <dd>{tip.user_name ?? 'Anónimo'}</dd>
              <dt>Municipio</dt>
              <dd>{tip.municipio ?? 'No especificado'}</dd>
              <dt>Departamento</dt>
              <dd>{tip.departamento ?? departamento}</dd>
            </dl>
          </>
        ),
      };
    }

    const reviewer = selected.item;
    const authoredTips = tipsByUser.get(normalizeText(reviewer.user_name)) ?? [];

    return {
      eyebrow: 'Reseñante de la comunidad',
      title: reviewer.user_name ?? 'Usuario anónimo',
      municipio: reviewer.municipio,
      body: (
        <>
          <dl className="detail-dl">
            <dt>Municipio</dt>
            <dd>{reviewer.municipio ?? 'No especificado'}</dd>
            <dt>Departamento</dt>
            <dd>{reviewer.departamento ?? departamento}</dd>
            <dt>Tips en muestra</dt>
            <dd>{authoredTips.length}</dd>
          </dl>

          <div>
            <h3 className="detail-section-title">
              Opiniones en la muestra cargada ({authoredTips.length})
            </h3>
            {authoredTips.length === 0 ? (
              <p className="state-text">
                Este reseñante no tiene tips visibles dentro de la muestra actual de opiniones.
              </p>
            ) : (
              <div className="detail-related-list">
                {authoredTips.map((t, idx) => (
                  <div key={`${t.tip?.tip_id ?? idx}`} className="detail-related-item">
                    <div className="detail-related-head">
                      <span className="detail-related-author">
                        {t.tip?.reviewed_place ?? 'Sitio sin especificar'}
                      </span>
                      <span>{formatTipDate(t.tip?.date)}</span>
                    </div>
                    <p>{t.tip?.comment?.trim() || 'Sin comentario escrito.'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ),
    };
  }, [selected, rawTips, tipsByUser, departamento]);

  const searchPlaceholder =
    activeTab === 'sitios'
      ? 'Buscar sitio, categoría o municipio…'
      : activeTab === 'opiniones'
        ? 'Buscar lugar, comentario o autor…'
        : 'Buscar reseñante o municipio…';

  return (
    <div className="view-enter" key={`datos-${departamento}`}>
      <div className="block-header block-header-row">
        <div>
          <h1 className="block-title">Explorador de datos de {departamento}</h1>
          <p className="block-sub">
            Analiza sitios, opiniones de visitantes y comunidad. Selecciona un registro para ver su
            detalle completo o saltar al mapa.
          </p>
        </div>
        <button
          type="button"
          className="export-trigger-btn"
          onClick={() => setExportOpen(true)}
          disabled={activeChartsLoading || activeChartsError || activeExportCount === 0}
        >
          <DownloadIcon size={15} />
          <span>Exportar</span>
        </button>
      </div>

      <div className="explorer-top-row">
        <div className="tabs" role="tablist" aria-label="Entidades de datos">
          {EXPLORER_TABS.map((t, idx) => (
            <button
              key={t.key}
              id={`tab-${t.key}`}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              aria-controls={`panel-${t.key}`}
              tabIndex={activeTab === t.key ? 0 : -1}
              className={`tab ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => handleTabChange(t.key)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {t.label}
              <span className="tab-count">{tabCount(t.key)}</span>
            </button>
          ))}
        </div>

        {activeTab === 'opiniones' && (
          <div className="view-toggle" role="group" aria-label="Modo de visualización">
            <button
              type="button"
              className={`view-toggle-btn ${tipsView === 'cards' ? 'active' : ''}`}
              aria-pressed={tipsView === 'cards'}
              onClick={() => setTipsView('cards')}
            >
              <GridIcon size={15} />
              <span>Tarjetas</span>
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${tipsView === 'table' ? 'active' : ''}`}
              aria-pressed={tipsView === 'table'}
              onClick={() => setTipsView('table')}
            >
              <ListIcon size={15} />
              <span>Tabla</span>
            </button>
          </div>
        )}
      </div>

      {/* Mini-widgets analíticos clicables con Recharts */}
      <ExplorerCharts
        activeTab={activeTab}
        isLoading={activeChartsLoading}
        isError={activeChartsError}
        sites={unifiedSites}
        tips={rawTips}
        reviewers={reviewerRows}
        activeCategory={categoryFilter}
        activeMunicipio={municipioFilter}
        onSelectCategory={handleToggleCategory}
        onSelectMunicipio={handleToggleMunicipio}
        onSelectAuthor={handleSelectAuthor}
      />

      <div
        id={`panel-${activeTab}`}
        className="panel"
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {/* Barra de filtros unificada */}
        <div className="explorer-filters">
          <div className="explorer-field explorer-field-search">
            <label htmlFor="explorer-search" className="explorer-field-label">
              Buscar
            </label>
            <div className="search-box">
              <SearchIcon className="search-icon" size={16} />
              <input
                id="explorer-search"
                className="search-input"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
              />
            </div>
          </div>

          <div className="explorer-field">
            <label htmlFor="filter-municipio" className="explorer-field-label">
              Municipio
            </label>
            <div className="explorer-select-wrap">
              <select
                id="filter-municipio"
                className="explorer-select"
                value={municipioFilter}
                onChange={(e) => setMunicipioFilter(e.target.value)}
              >
                <option value="">Todos ({municipalityOptions.length})</option>
                {municipalityOptions.map((mun) => (
                  <option key={mun} value={mun}>
                    {mun}
                  </option>
                ))}
              </select>
              <ChevronIcon size={13} className="explorer-chev" />
            </div>
          </div>

          {activeTab === 'sitios' && (
            <>
              <div className="explorer-field">
                <label htmlFor="filter-source" className="explorer-field-label">
                  Fuente
                </label>
                <div className="explorer-select-wrap">
                  <select
                    id="filter-source"
                    className="explorer-select"
                    value={sourceFilter}
                    onChange={(e) =>
                      setSourceFilter(e.target.value as 'all' | SiteSource)
                    }
                  >
                    <option value="all">Todas</option>
                    <option value="foursquare">Foursquare</option>
                    <option value="google">Google Maps</option>
                  </select>
                  <ChevronIcon size={13} className="explorer-chev" />
                </div>
              </div>

              <div className="explorer-field">
                <label htmlFor="filter-category" className="explorer-field-label">
                  Categoría
                </label>
                <div className="explorer-select-wrap">
                  <select
                    id="filter-category"
                    className="explorer-select"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <option value="">Todas ({categoryOptions.length})</option>
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <ChevronIcon size={13} className="explorer-chev" />
                </div>
              </div>

              <div className="explorer-field">
                <label htmlFor="filter-rating" className="explorer-field-label">
                  Calificación
                </label>
                <div className="explorer-select-wrap">
                  <select
                    id="filter-rating"
                    className="explorer-select"
                    value={ratingFilter}
                    onChange={(e) => setRatingFilter(e.target.value as RatingFilter)}
                  >
                    <option value="all">Todas</option>
                    <option value="high">Alta (≥ 4/5 · ≥ 8/10)</option>
                    <option value="mid">Media-alta (≥ 3/5 · ≥ 6/10)</option>
                    <option value="rated">Con calificación</option>
                    <option value="unrated">Sin calificación</option>
                  </select>
                  <ChevronIcon size={13} className="explorer-chev" />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Barra de alcance de muestra */}
        <div className="explorer-meta-bar">
          <span className="explorer-sample-note">{metaText}</span>
          {clearButton}
        </div>

        {renderPanelContent()}
      </div>

      {/* Drawer lateral de detalle completo */}
      <DetailDrawer
        open={Boolean(selected && drawerMeta)}
        eyebrow={drawerMeta?.eyebrow}
        title={drawerMeta?.title ?? ''}
        onClose={closeDrawer}
        footer={
          drawerMeta && (
            <Link
              to={buildMapHref(departamento, drawerMeta.municipio)}
              className="retry-btn drawer-primary-link"
              onClick={closeDrawer}
            >
              <span>
                {drawerMeta.municipio
                  ? `Ver ${drawerMeta.municipio} en mapa`
                  : `Ver ${departamento} en mapa`}
              </span>
              <ArrowRightIcon size={15} />
            </Link>
          )
        }
      >
        {drawerMeta?.body}
      </DetailDrawer>
      {/* Modal centrado independiente de reportes descargables (CSV / JSON) */}
      {activeTab === 'sitios' ? (
        <ExportModal<UnifiedSite>
          open={exportOpen}
          onClose={closeExport}
          departamento={departamento}
          datasetKey="sitios"
          datasetLabel="Sitios (Foursquare + Google)"
          rows={filteredSites}
          columns={siteExportColumns}
          hasActiveFilters={hasSitiosFilters}
        />
      ) : activeTab === 'opiniones' ? (
        <ExportModal<Tip>
          open={exportOpen}
          onClose={closeExport}
          departamento={departamento}
          datasetKey="opiniones"
          datasetLabel="Opiniones y tips"
          rows={filteredTips}
          columns={tipExportColumns}
          hasActiveFilters={hasSimpleFilters}
        />
      ) : (
        <ExportModal<ReviewerRow>
          open={exportOpen}
          onClose={closeExport}
          departamento={departamento}
          datasetKey="comunidad"
          datasetLabel="Comunidad (reseñantes)"
          rows={filteredReviewers}
          columns={reviewerExportColumns}
          hasActiveFilters={hasSimpleFilters}
        />
      )}
    </div>
  );
}
