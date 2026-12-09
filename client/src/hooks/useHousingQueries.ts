import { useQuery } from '@tanstack/react-query';
import {
  fetchAreas,
  fetchBuildersCatalog,
  fetchCities,
  fetchSubareas,
} from '../api/housingApi';
import { fetchPortalsCatalog } from '../api/portalApi';

export function useBuildersQuery() {
  return useQuery({
    queryKey: ['builders'],
    queryFn: fetchBuildersCatalog,
    staleTime: 1000 * 60 * 60,
  });
}

export function useCitiesQuery() {
  return useQuery({
    queryKey: ['locations', 'cities'],
    queryFn: fetchCities,
    staleTime: 1000 * 60 * 60,
  });
}

export function useAreasQuery(cityCode: string) {
  return useQuery({
    queryKey: ['locations', 'areas', cityCode],
    queryFn: () => fetchAreas(cityCode),
    enabled: Boolean(cityCode),
    staleTime: 1000 * 60 * 60,
  });
}

export function useSubareasQuery(postCode: string) {
  return useQuery({
    queryKey: ['locations', 'subareas', postCode],
    queryFn: () => fetchSubareas(postCode),
    enabled: /^\d{3}$/.test(postCode),
    staleTime: 1000 * 60 * 60,
  });
}

export function usePortalsCatalogQuery() {
  return useQuery({
    queryKey: ['portals', 'catalog'],
    queryFn: fetchPortalsCatalog,
    staleTime: 1000 * 60 * 60,
  });
}
