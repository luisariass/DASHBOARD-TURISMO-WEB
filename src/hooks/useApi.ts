import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import {
  SitesResponse,
  ReviewersResponse,
  TipsResponse,
  HeatmapResponse,
  NameListResponse,
} from '@/types/api';

// Departamentos del Caribe colombiano (nombres exactos que usa la API)
const departamentosCaribe = [
  'Atlántico',
  'Bolívar',
  'Córdoba',
  'Sucre',
  'Magdalena',
  'La Guajira',
  'Cesar',
  'Archipiélago De San Andrés Providencia Y Santa Catalina',
];

export function useDepartamentos() {
  return departamentosCaribe;
}

// Municipios de un departamento (Foursquare)
export function useMunicipalities(dep: string | undefined) {
  return useQuery({
    queryKey: ['municipios', dep],
    queryFn: async () => {
      const url = dep
        ? `/foursquare/municipios?departamento=${dep}`
        : '/foursquare/municipios';
      const { data } = await apiClient.get<NameListResponse>(url);
      return data.nombres;
    },
    enabled: !!dep,
  });
}

// Sitios turísticos Foursquare
export function useSites(dep: string | undefined) {
  return useQuery({
    queryKey: ['sites', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<SitesResponse>(
        `/foursquare/sities?departamento=${dep}&limit=100`,
      );
      return data;
    },
    enabled: !!dep,
  });
}

// Reseñantes Foursquare
export function useReviewers(dep: string | undefined) {
  return useQuery({
    queryKey: ['reviewers', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<ReviewersResponse>(
        `/foursquare/reviewers?departamento=${dep}&limit=100`,
      );
      return data;
    },
    enabled: !!dep,
  });
}

// Tips Foursquare
export function useTips(dep: string | undefined) {
  return useQuery({
    queryKey: ['tips', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<TipsResponse>(
        `/foursquare/tips?departamento=${dep}&limit=100`,
      );
      return data;
    },
    enabled: !!dep,
  });
}

// Sitios turísticos Google Maps
export function useGoogleSites(dep: string | undefined) {
  return useQuery({
    queryKey: ['google-sites', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<SitesResponse>(
        `/google/sities?departamento=${dep}&limit=100`,
      );
      return data;
    },
    enabled: !!dep,
  });
}

// Heatmap de densidad (Foursquare) — acepta municipio opcional
export function useHeatmapData(dep: string | undefined, mun?: string | undefined) {
  return useQuery({
    queryKey: ['heatmap', dep, mun],
    queryFn: async () => {
      let url = `/foursquare/heatmap?departamento=${dep}`;
      if (mun) {
        url += `&municipio=${mun}`;
      }
      const { data } = await apiClient.get<HeatmapResponse>(url);
      return data.points;
    },
    enabled: !!dep,
  });
}
