import React from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDepartamentos } from '@/hooks/useApi';
import {
  departmentToSlug,
  municipalityToSlug,
  slugToDepartment,
} from '@/utils/slugs';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ViewKey } from '@/components/Sidebar';
import { EmptyState, SelectPrompt } from '@/components/States';
import { MapIcon } from '@/components/icons';
import { ResumenPage } from '@/pages/ResumenPage';
import { MapaPage } from '@/pages/MapaPage';
import { DatosPage } from '@/pages/DatosPage';

const VALID_VIEWS: ViewKey[] = ['resumen', 'mapa', 'datos'];

function parseViewParam(value: string | null, fallback: ViewKey): ViewKey {
  if (value && VALID_VIEWS.includes(value as ViewKey)) {
    return value as ViewKey;
  }
  return fallback;
}

function buildDashboardHref(
  basePath: string,
  targetView: ViewKey,
  hasMunicipio: boolean,
): string {
  const defaultView: ViewKey = hasMunicipio ? 'mapa' : 'resumen';
  if (targetView === defaultView) {
    return basePath;
  }
  return `${basePath}?vista=${targetView}`;
}

/**
 * Orquestador ligero de ruta: lee los parámetros de la URL (/:departamento,
 * /:departamento/:municipio y ?vista=), valida el departamento y delega la
 * carga de datos y renderizado a la página activa.
 */
export function DashboardPage({ notFound = false }: { notFound?: boolean }) {
  const { departamento: depSlugParam, municipio: munSlugParam } = useParams<{
    departamento?: string;
    municipio?: string;
  }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const departamentos = useDepartamentos();
  const departamentoSlug = notFound ? undefined : depSlugParam;
  const municipioSlug = notFound ? undefined : munSlugParam;

  const departamento = slugToDepartment(departamentoSlug);
  const invalidDepartment = Boolean(departamentoSlug) && !departamento;
  const hasMunicipio = Boolean(departamento && municipioSlug);

  const defaultView: ViewKey = hasMunicipio ? 'mapa' : 'resumen';
  const activeView = parseViewParam(searchParams.get('vista'), defaultView);

  const basePath = departamento
    ? `/${departmentToSlug(departamento)}${municipioSlug ? `/${municipioSlug}` : ''}`
    : '/';

  const getViewHref = (targetView: ViewKey) =>
    buildDashboardHref(basePath, targetView, hasMunicipio);

  const handleDepartamentoChange = (newDep: string | undefined) => {
    if (!newDep) {
      navigate('/');
      return;
    }
    const nextPath = `/${departmentToSlug(newDep)}`;
    // Conserva la sección activa salvo si se viene de una ruta inválida o no encontrada
    if (notFound || invalidDepartment) {
      navigate(nextPath);
      return;
    }
    navigate(buildDashboardHref(nextPath, activeView, false));
  };

  const handleMunicipioChange = (newMun: string | undefined) => {
    if (!departamento) return;
    const depPath = `/${departmentToSlug(departamento)}`;
    if (!newMun) {
      navigate(buildDashboardHref(depPath, 'mapa', false));
      return;
    }
    navigate(`/${departmentToSlug(departamento)}/${municipalityToSlug(newMun)}`);
  };

  const renderContent = () => {
    if (notFound) {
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

    if (invalidDepartment) {
      return (
        <div className="panel view-enter">
          <EmptyState
            title="Departamento no encontrado"
            message={`No reconocemos el departamento «${departamentoSlug}». Elige uno de los departamentos del Caribe en el selector superior.`}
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

    if (!departamento) {
      return (
        <div className="panel view-enter">
          <SelectPrompt />
        </div>
      );
    }

    switch (activeView) {
      case 'mapa':
        return (
          <MapaPage
            departamento={departamento}
            municipioSlug={municipioSlug}
            onMunicipioChange={handleMunicipioChange}
          />
        );
      case 'datos':
        return <DatosPage departamento={departamento} />;
      case 'resumen':
      default:
        return <ResumenPage departamento={departamento} />;
    }
  };

  return (
    <DashboardLayout
      activeView={activeView}
      getViewHref={getViewHref}
      departamento={departamento}
      departamentos={departamentos}
      onDepartamentoChange={handleDepartamentoChange}
    >
      {renderContent()}
    </DashboardLayout>
  );
}
