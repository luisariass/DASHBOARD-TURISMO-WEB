import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Site, Tip } from '@/types/api';

type ExplorerTab = 'sitios' | 'opiniones' | 'comunidad';
type SiteSource = 'foursquare' | 'google';

interface ChartSite extends Site {
  source: SiteSource;
  normalizedScore: number | null;
}

interface ChartReviewer {
  municipio?: string;
  user_name?: string;
  sampleTipCount: number;
}

interface CountDatum {
  label: string;
  shortLabel: string;
  count: number;
}

interface SourceComparisonDatum {
  source: SiteSource;
  label: string;
  count: number;
  avgNative: string;
  scaleLabel: string;
  color: string;
}

interface ExplorerChartsProps {
  activeTab: ExplorerTab;
  isLoading: boolean;
  isError: boolean;
  sites: ChartSite[];
  tips: Tip[];
  reviewers: ChartReviewer[];
  activeCategory: string;
  activeMunicipio: string;
  onSelectCategory: (category: string) => void;
  onSelectMunicipio: (municipio: string) => void;
  onSelectAuthor: (author: string) => void;
}

const MAX_BARS = 6;

function truncateLabel(text: string, max = 18): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function buildTopCounts(values: (string | undefined | null)[]): CountDatum[] {
  const counts = new Map<string, number>();
  for (const raw of values) {
    const clean = raw?.trim();
    if (!clean) continue;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
    .slice(0, MAX_BARS)
    .map(([label, count]) => ({
      label,
      shortLabel: truncateLabel(label),
      count,
    }));
}

function avgFormatted(values: (number | null | undefined)[]): string {
  const valid = values.filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v),
  );
  if (valid.length === 0) return 'N/D';
  return (valid.reduce((acc, v) => acc + v, 0) / valid.length).toFixed(1);
}

/**
 * Franja de mini-widgets analíticos con Recharts sobre la muestra cargada.
 * Permite hacer clic en categorías, municipios o autores para filtrar la vista inferior.
 */
export function ExplorerCharts({
  activeTab,
  isLoading,
  isError,
  sites,
  tips,
  reviewers,
  activeCategory,
  activeMunicipio,
  onSelectCategory,
  onSelectMunicipio,
  onSelectAuthor,
}: ExplorerChartsProps) {
  const topSiteCategories = useMemo(
    () => buildTopCounts(sites.map((s) => s.categoria)),
    [sites],
  );

  const topSiteMunicipalities = useMemo(
    () => buildTopCounts(sites.map((s) => s.municipio)),
    [sites],
  );

  const sourceComparison = useMemo<SourceComparisonDatum[]>(() => {
    const fsq = sites.filter((s) => s.source === 'foursquare');
    const goo = sites.filter((s) => s.source === 'google');
    return [
      {
        source: 'foursquare',
        label: 'Foursquare',
        count: fsq.length,
        avgNative: avgFormatted(fsq.map((s) => s.puntuacion)),
        scaleLabel: '/10',
        color: '#0369a1',
      },
      {
        source: 'google',
        label: 'Google Maps',
        count: goo.length,
        avgNative: avgFormatted(goo.map((s) => s.puntuacion)),
        scaleLabel: '/5',
        color: '#0f766e',
      },
    ];
  }, [sites]);

  const topTipCategories = useMemo(
    () => buildTopCounts(tips.map((t) => t.tip?.reviewed_category)),
    [tips],
  );

  const topTipMunicipalities = useMemo(
    () => buildTopCounts(tips.map((t) => t.municipio)),
    [tips],
  );

  const topReviewerMunicipalities = useMemo(
    () => buildTopCounts(reviewers.map((r) => r.municipio)),
    [reviewers],
  );

  const topAuthors = useMemo<CountDatum[]>(() => {
    return [...reviewers]
      .filter((r) => r.user_name?.trim() && r.sampleTipCount > 0)
      .sort((a, b) => b.sampleTipCount - a.sampleTipCount)
      .slice(0, MAX_BARS)
      .map((r) => ({
        label: r.user_name!.trim(),
        shortLabel: truncateLabel(r.user_name!.trim()),
        count: r.sampleTipCount,
      }));
  }, [reviewers]);

  if (isError) return null;

  if (isLoading) {
    const count = activeTab === 'sitios' ? 3 : 2;
    return (
      <div
        className={`charts-grid ${count === 3 ? 'cols-3' : 'cols-2'}`}
        role="status"
        aria-live="polite"
        aria-label="Cargando gráficos de resumen"
      >
        <span className="sr-only">Cargando gráficos de resumen…</span>
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="skeleton skeleton-chart-card" aria-hidden="true" />
        ))}
      </div>
    );
  }

  const hasData =
    activeTab === 'sitios'
      ? sites.length > 0
      : activeTab === 'opiniones'
        ? tips.length > 0
        : reviewers.length > 0;

  if (!hasData) return null;

  const renderHorizontalBarCard = (
    title: string,
    subtitle: string,
    data: CountDatum[],
    activeValue: string,
    baseColor: string,
    onBarClick?: (label: string) => void,
  ) => {
    const summaryText = data.map((d) => `${d.label}: ${d.count}`).join(', ');

    return (
      <article className="chart-card">
        <div className="chart-card-head">
          <h2 className="chart-card-title">{title}</h2>
          <span className="chart-card-sub">{subtitle}</span>
        </div>

        {data.length === 0 ? (
          <p className="chart-empty-note">Sin datos suficientes en la muestra.</p>
        ) : (
          <>
            <div
              className="chart-canvas"
              aria-hidden={onBarClick ? 'true' : undefined}
              role={onBarClick ? undefined : 'img'}
              aria-label={onBarClick ? undefined : `${title}. ${summaryText}`}
            >
              <ResponsiveContainer width="100%" height={200} minWidth={0}>
                <BarChart
                  data={data}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#5b6b68' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortLabel"
                    width={106}
                    tick={{ fontSize: 11, fill: '#0f2320' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
                    formatter={(value: unknown) => [`${String(value)} registros`, 'Cantidad']}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.label ?? ''
                    }
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #cbd5e1',
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="count"
                    radius={[0, 6, 6, 0]}
                    barSize={16}
                    style={onBarClick ? { cursor: 'pointer' } : undefined}
                    onClick={
                      onBarClick
                        ? (barData) => {
                            const item = barData as {
                              label?: string;
                              payload?: { label?: string };
                            };
                            const label = item?.payload?.label ?? item?.label;
                            if (label) onBarClick(label);
                          }
                        : undefined
                    }
                  >
                    {data.map((entry) => {
                      const isActive =
                        Boolean(activeValue) &&
                        entry.label.toLowerCase() === activeValue.toLowerCase();
                      return (
                        <Cell
                          key={entry.label}
                          fill={isActive ? '#b45309' : baseColor}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {onBarClick && (
              <div className="chart-chip-list" role="group" aria-label={`Filtrar por ${title.toLowerCase()}`}>
                {data.map((entry) => {
                  const isActive =
                    Boolean(activeValue) &&
                    entry.label.toLowerCase() === activeValue.toLowerCase();
                  return (
                    <button
                      key={entry.label}
                      type="button"
                      className={`chart-chip ${isActive ? 'active' : ''}`}
                      aria-pressed={isActive}
                      aria-label={`Filtrar por ${entry.label} (${entry.count} ${entry.count === 1 ? 'registro' : 'registros'})`}
                      onClick={() => onBarClick(entry.label)}
                    >
                      <span>{entry.shortLabel}</span>
                      <span className="chart-chip-count">{entry.count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </article>
    );
  };

  return (
    <section className="explorer-charts-wrap" aria-label="Resumen visual de la muestra">
      <div className="explorer-charts-meta">
        <span>Panorama rápido de la muestra cargada (hasta 100 registros por fuente).</span>
      </div>

      {activeTab === 'sitios' && (
        <div className="charts-grid cols-3">
          {renderHorizontalBarCard(
            'Top categorías',
            'Clic en una barra para filtrar',
            topSiteCategories,
            activeCategory,
            '#0f766e',
            onSelectCategory,
          )}

          <article className="chart-card">
            <div className="chart-card-head">
              <h2 className="chart-card-title">Foursquare vs. Google Maps</h2>
              <span className="chart-card-sub">Volumen y rating promedio nativo</span>
            </div>
            <div className="source-compare-list">
              {sourceComparison.map((item) => {
                const maxCount = Math.max(
                  1,
                  ...sourceComparison.map((s) => s.count),
                );
                const scale = item.count / maxCount;
                return (
                  <div key={item.source} className="source-compare-item">
                    <div className="source-compare-top">
                      <span className="source-compare-label">{item.label}</span>
                      <span className="source-compare-stats">
                        <strong>{item.count}</strong> sitios ·{' '}
                        {item.avgNative === 'N/D'
                          ? 'Sin rating'
                          : `${item.avgNative}${item.scaleLabel}`}
                      </span>
                    </div>
                    <div className="source-compare-track" aria-hidden="true">
                      <div
                        className="source-compare-fill"
                        style={{
                          transform: `scaleX(${scale})`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          {renderHorizontalBarCard(
            'Top municipios',
            'Clic en una barra para filtrar',
            topSiteMunicipalities,
            activeMunicipio,
            '#14b8a6',
            onSelectMunicipio,
          )}
        </div>
      )}

      {activeTab === 'opiniones' && (
        <div className="charts-grid cols-2">
          {renderHorizontalBarCard(
            'Categorías más reseñadas',
            'Según categoría del lugar',
            topTipCategories,
            '',
            '#0f766e',
          )}
          {renderHorizontalBarCard(
            'Top municipios en opiniones',
            'Clic en una barra para filtrar',
            topTipMunicipalities,
            activeMunicipio,
            '#14b8a6',
            onSelectMunicipio,
          )}
        </div>
      )}

      {activeTab === 'comunidad' && (
        <div className="charts-grid cols-2">
          {renderHorizontalBarCard(
            'Municipios con más reseñantes',
            'Clic en una barra para filtrar',
            topReviewerMunicipalities,
            activeMunicipio,
            '#0f766e',
            onSelectMunicipio,
          )}
          {renderHorizontalBarCard(
            'Autores más activos',
            'Clic para buscar sus registros',
            topAuthors,
            '',
            '#0369a1',
            onSelectAuthor,
          )}
        </div>
      )}
    </section>
  );
}
