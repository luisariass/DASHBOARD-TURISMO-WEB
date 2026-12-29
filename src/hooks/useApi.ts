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
export const departamentosCaribe = [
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
      const { data } = await apiClient.get<NameListResponse>(
        '/foursquare/municipios',
        { params: dep ? { departamento: dep } : undefined },
      );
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
      const { data } = await apiClient.get<SitesResponse>('/foursquare/sities', {
        params: { departamento: dep, limit: 100 },
      });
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
        '/foursquare/reviewers',
        { params: { departamento: dep, limit: 100 } },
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
      const { data } = await apiClient.get<TipsResponse>('/foursquare/tips', {
        params: { departamento: dep, limit: 100 },
      });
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
      const { data } = await apiClient.get<SitesResponse>('/google/sities', {
        params: { departamento: dep, limit: 100 },
      });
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
      const { data } = await apiClient.get<HeatmapResponse>(
        '/foursquare/heatmap',
        {
          params: {
            departamento: dep,
            ...(mun ? { municipio: mun } : {}),
          },
        },
      );
      return data.points;
    },
    enabled: !!dep,
  });
}
