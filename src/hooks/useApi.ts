import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { SitesResponse, ReviewersResponse, TipsResponse, HeatmapResponse } from '@/types/api';

const departamentosCaribe = [
  'Atlántico', 'Bolívar', 'Córdoba', 'Sucre', 'Magdalena', 'La Guajira', 'Cesar', 'Archipiélago De San Andrés Providencia Y Santa Catalina'
];

export function useDepartamentos() {
  return departamentosCaribe;
}

// Hook para sitios de Foursquare
export function useSites(dep: string | undefined) {
  return useQuery({
    queryKey: ['sites', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<SitesResponse>(`/foursquare/sities?departamento=${dep}&limit=100`);
      return data;
    },
    enabled: !!dep // Solo ejecuta la query si 'dep' tiene un valor
  });
}

// Hook para reseñantes de Foursquare
export function useReviewers(dep: string | undefined) {
  return useQuery({
    queryKey: ['reviewers', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<ReviewersResponse>(`/foursquare/reviewers?departamento=${dep}&limit=100`);
      return data;
    },
    enabled: !!dep
  });
}

// Hook para tips de Foursquare
export function useTips(dep: string | undefined) {
  return useQuery({
    queryKey: ['tips', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<TipsResponse>(`/foursquare/tips?departamento=${dep}&limit=100`);
      return data;
    },
    enabled: !!dep
  });
}

// Hook para sitios de Google
export function useGoogleSites(dep: string | undefined) {
  return useQuery({
    queryKey: ['google-sites', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<SitesResponse>(`/google/sities_clean?departamento=${dep}&limit=100`);
      return data;
    },
    enabled: !!dep
  });
}

export function useHeatmapData(dep: string | undefined) {
  return useQuery({
    queryKey: ['heatmap', dep],
    queryFn: async () => {
      const { data } = await apiClient.get<HeatmapResponse>(`/foursquare/heatmap?departamento=${dep}`);
      return data.points;
    },
    enabled: !!dep
  });
}