import { useQuery } from '@tanstack/react-query';
import { apiClient, buildQuery } from '@/api/client';
import { SitesResponse, ReviewersResponse, TipsResponse } from '@/types/api';

const departamentosCaribe = [
  'Atlántico',
  'Bolívar',
  'Córdoba',
  'Sucre',
  'Magdalena',
  'La Guajira',
  'Cesar',
  'San Andrés '
];

export function useDepartamentos() {
  return departamentosCaribe;
}

export function useSites(dep: string | undefined) {
  return useQuery({
    queryKey: ['sites', dep],
    queryFn: async () => {
      const url = buildQuery('/foursquare/sities_clean', { departamento: dep });
      const { data } = await apiClient.get<SitesResponse>(url);
      return data;
    },
    enabled: Boolean(dep)
  });
}

export function useReviewers(dep: string | undefined) {
  return useQuery({
    queryKey: ['reviewers', dep],
    queryFn: async () => {
      const url = buildQuery('/foursquare/reseñantes', { departamento: dep });
      const { data } = await apiClient.get<ReviewersResponse>(url);
      return data;
    },
    enabled: Boolean(dep)
  });
}

export function useTips(dep: string | undefined) {
  return useQuery({
    queryKey: ['tips', dep],
    queryFn: async () => {
      const url = buildQuery('/foursquare/tips_expand', { departamento: dep });
      const { data } = await apiClient.get<TipsResponse>(url);
      return data;
    },
    enabled: Boolean(dep)
  });
}

export function useGoogleSites(dep: string | undefined) {
  return useQuery({
    queryKey: ['google-sites', dep],
    queryFn: async () => {
      const url = buildQuery('/google/sities', { departamento: dep });
      const { data } = await apiClient.get<SitesResponse>(url);
      return data;
    },
    enabled: Boolean(dep)
  });
}
