import React, { useMemo } from 'react';
import {
  useSites,
  useReviewers,
  useTips,
  useGoogleSites,
} from '@/hooks/useApi';
import { StatCard } from '@/components/StatCard';
import {
  EmptyState,
  ErrorState,
  StatSkeletonGrid,
} from '@/components/States';
import {
  PinIcon,
  UsersIcon,
  ChatIcon,
  StarIcon,
} from '@/components/icons';

interface ResumenPageProps {
  departamento: string;
}

/**
 * Vista de resumen de KPIs por departamento.
 * Consume únicamente los endpoints necesarios y distingue carga, vacío,
 * error total y error parcial (evitando mostrar ceros falsos si falla la API).
 */
export function ResumenPage({ departamento }: ResumenPageProps) {
  const sites = useSites(departamento);
  const reviewers = useReviewers(departamento);
  const tips = useTips(departamento);
  const google = useGoogleSites(departamento);

  const isLoading =
    sites.isLoading || reviewers.isLoading || tips.isLoading || google.isLoading;

  const failedSources = [
    sites.isError && { label: 'Sitios Foursquare', refetch: sites.refetch },
    reviewers.isError && { label: 'Reseñantes', refetch: reviewers.refetch },
    tips.isError && { label: 'Tips', refetch: tips.refetch },
    google.isError && { label: 'Sitios Google', refetch: google.refetch },
  ].filter(Boolean) as { label: string; refetch: () => void }[];

  const allFailed = failedSources.length === 4;

  const refetchFailed = () => {
    failedSources.forEach((src) => src.refetch());
  };

  const totalSites = sites.data?.total ?? 0;
  const totalReviewers = reviewers.data?.total ?? 0;
  const totalTips = tips.data?.total_tips ?? 0;
  const totalGoogleSites = google.data?.sitios?.length ?? 0;

  const googleAvg = useMemo(() => {
    const rated = (google.data?.sitios ?? []).filter(
      (s): s is typeof s & { puntuacion: number } =>
        typeof s.puntuacion === 'number' && Number.isFinite(s.puntuacion),
    );
    if (rated.length === 0) return 'N/D';
    const sum = rated.reduce((acc, s) => acc + s.puntuacion, 0);
    return (sum / rated.length).toFixed(1);
  }, [google.data]);

  const isEmpty =
    !isLoading &&
    failedSources.length === 0 &&
    totalSites === 0 &&
    totalReviewers === 0 &&
    totalTips === 0 &&
    totalGoogleSites === 0;

  return (
    <div className="view-enter stack-lg" key={`resumen-${departamento}`}>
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

      {isLoading ? (
        <StatSkeletonGrid count={4} />
      ) : allFailed ? (
        <div className="panel">
          <ErrorState
            message={`No pudimos cargar las estadísticas de ${departamento}. Revisa tu conexión e inténtalo de nuevo.`}
            onRetry={refetchFailed}
          />
        </div>
      ) : isEmpty ? (
        <div className="panel">
          <EmptyState
            title="Sin datos registrados"
            message={`Todavía no hay sitios, reseñantes ni tips disponibles para ${departamento}. Prueba seleccionando otro departamento.`}
            icon={<PinIcon size={26} />}
          />
        </div>
      ) : (
        <>
          {failedSources.length > 0 && (
            <div className="inline-alert" role="alert">
              <span>
                No pudimos actualizar: {failedSources.map((s) => s.label).join(', ')}. Los demás
                indicadores siguen disponibles.
              </span>
              <button
                type="button"
                className="inline-alert-action"
                onClick={refetchFailed}
              >
                Reintentar
              </button>
            </div>
          )}

          <div className="stats-grid">
            <StatCard
              icon={<PinIcon size={22} />}
              value={sites.isError ? '—' : totalSites.toLocaleString('es-CO')}
              label="Sitios turísticos"
              hint="Foursquare"
            />
            <StatCard
              icon={<UsersIcon size={22} />}
              value={reviewers.isError ? '—' : totalReviewers.toLocaleString('es-CO')}
              label="Reseñantes"
              hint="Comunidad"
            />
            <StatCard
              icon={<ChatIcon size={22} />}
              value={tips.isError ? '—' : totalTips.toLocaleString('es-CO')}
              label="Reseñas y tips"
              hint="Opiniones"
            />
            <StatCard
              icon={<StarIcon size={22} />}
              value={google.isError ? '—' : googleAvg}
              label="Rating promedio Google"
              hint="Sobre 5.0"
              variant="accent"
            />
          </div>
        </>
      )}
    </div>
  );
}
