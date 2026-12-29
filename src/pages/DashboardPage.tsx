import React, { Suspense, lazy } from 'react';
import {
  Navigate,
  Outlet,
  useMatch,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { useDepartamentos } from '@/hooks/useApi';
import {
  departmentToSlug,
  municipalityToSlug,
  slugToDepartment,
} from '@/utils/slugs';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ViewKey } from '@/components/Sidebar';
import { EmptyState, MapSkeleton, SelectPrompt, TableSkeleton } from '@/components/States';
import { MapIcon } from '@/components/icons';
import { ResumenPage } from '@/pages/ResumenPage';

// Code-splitting por ruta para mantener ligero el bundle inicial (Leaflet y Recharts se descargan bajo demanda)
const MapaPage = lazy(() =>
  import('@/pages/MapaPage').then((mod) => ({ default: mod.MapaPage })),
);
const DatosPage = lazy(() =>
  import('@/pages/DatosPage').then((mod) => ({ default: mod.DatosPage })),
);

interface DepartmentContext {
  departamento: string;
}

function buildSectionHref(depSlug: string, view: ViewKey): string {
  return `/${depSlug}/${view}`;
}

/**
 * Shell de rutas anidadas (Esquema B):
 *   /:departamento/resumen
 *   /:departamento/mapa
 *   /:departamento/mapa/:municipio
 *   /:departamento/datos
 *
 * Cada sección del Sidebar enlaza únicamente a su propio path sin arrastrar
 * :municipio hacia vistas que solo filtran por departamento.
 */
export function DashboardShell() {
  const departamentos = useDepartamentos();
  const navigate = useNavigate();

  const depMatch = useMatch('/:departamento/*');
  const resumenMatch = useMatch('/:departamento/resumen');
  const mapaMatch = useMatch('/:departamento/mapa');
  const mapaMunMatch = useMatch('/:departamento/mapa/:municipio');
  const datosMatch = useMatch('/:departamento/datos');

  const departamento = slugToDepartment(depMatch?.params.departamento);
  const depSlug = departamento ? departmentToSlug(departamento) : undefined;

  const activeView: ViewKey | undefined = departamento
    ? mapaMatch || mapaMunMatch
      ? 'mapa'
      : datosMatch
        ? 'datos'
        : resumenMatch
          ? 'resumen'
          : undefined
    : undefined;

  const getViewHref = (targetView: ViewKey) =>
    depSlug ? buildSectionHref(depSlug, targetView) : '/';

  const handleDepartamentoChange = (newDep: string | undefined) => {
    if (!newDep) {
      navigate('/');
      return;
    }
    const nextSlug = departmentToSlug(newDep);
    const nextView: ViewKey = activeView ?? 'resumen';
    navigate(buildSectionHref(nextSlug, nextView));
  };

  return (
    <DashboardLayout
      activeView={activeView}
      getViewHref={getViewHref}
      navDisabled={!departamento}
      departamento={departamento}
      departamentos={departamentos}
      onDepartamentoChange={handleDepartamentoChange}
    >
      <Outlet />
    </DashboardLayout>
  );
}

/**
 * Valida el segmento :departamento antes de renderizar sus rutas hijas.
 */
export function DepartmentRoute() {
  const { departamento: depSlugParam } = useParams<{ departamento?: string }>();
  const navigate = useNavigate();
  const departamento = slugToDepartment(depSlugParam);

  if (!departamento) {
    return (
      <div className="panel view-enter">
        <EmptyState
          title="Departamento no encontrado"
          message={`No reconocemos el departamento «${depSlugParam ?? ''}». Elige uno de los departamentos del Caribe en el selector superior.`}
          icon={<MapIcon size={26} />}
          action={
            <button type="button" className="retry-btn" onClick={() => navigate('/')}>
              Volver al inicio
            </button>
          }
        />
      </div>
    );
  }

  return <Outlet context={{ departamento } satisfies DepartmentContext} />;
}

export function DepartmentIndexRedirect() {
  const { departamento } = useOutletContext<DepartmentContext>();
  return <Navigate to={buildSectionHref(departmentToSlug(departamento), 'resumen')} replace />;
}

export function LegacyMunicipioRedirect() {
  const { departamento } = useOutletContext<DepartmentContext>();
  const { legacyMunicipio } = useParams<{ legacyMunicipio?: string }>();
  const depSlug = departmentToSlug(departamento);

  if (!legacyMunicipio) {
    return <Navigate to={buildSectionHref(depSlug, 'resumen')} replace />;
  }
  return <Navigate to={`/${depSlug}/mapa/${legacyMunicipio}`} replace />;
}

export function ResumenRoute() {
  const { departamento } = useOutletContext<DepartmentContext>();
  return <ResumenPage departamento={departamento} />;
}

export function DatosRoute() {
  const { departamento } = useOutletContext<DepartmentContext>();
  return (
    <Suspense
      fallback={
        <div className="panel view-enter">
          <TableSkeleton rows={6} />
        </div>
      }
    >
      <DatosPage departamento={departamento} />
    </Suspense>
  );
}

export function MapaRoute() {
  const { departamento } = useOutletContext<DepartmentContext>();
  const { municipio: municipioSlug } = useParams<{ municipio?: string }>();
  const navigate = useNavigate();

  const handleMunicipioChange = (newMun: string | undefined) => {
    const depSlug = departmentToSlug(departamento);
    if (!newMun) {
      navigate(`/${depSlug}/mapa`);
      return;
    }
    navigate(`/${depSlug}/mapa/${municipalityToSlug(newMun)}`);
  };

  return (
    <Suspense
      fallback={
        <div className="panel view-enter">
          <div className="map-frame">
            <MapSkeleton label="Cargando vista del mapa…" />
          </div>
        </div>
      }
    >
      <MapaPage
        departamento={departamento}
        municipioSlug={municipioSlug}
        onMunicipioChange={handleMunicipioChange}
      />
    </Suspense>
  );
}

export function HomePage() {
  return (
    <div className="panel view-enter">
      <SelectPrompt />
    </div>
  );
}

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="panel view-enter">
      <EmptyState
        title="Ruta no encontrada"
        message="La dirección solicitada no existe. Vuelve al inicio o elige un departamento en el selector superior."
        icon={<MapIcon size={26} />}
        action={
          <button type="button" className="retry-btn" onClick={() => navigate('/')}>
            Volver al inicio
          </button>
        }
      />
    </div>
  );
}
