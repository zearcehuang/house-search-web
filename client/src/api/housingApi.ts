import type {
  AreaOption,
  BuildersCatalogResponse,
  CityGroup,
  LocationListResponse,
  ResolvedLocation,
  SubareaOption,
} from '../types/housing';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function apiGet<T>(path: string, params?: URLSearchParams): Promise<T> {
  const query = params && params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${API_BASE}${path}${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const problem = (await response.json()) as { detail?: string; title?: string };
      detail = problem.detail || problem.title || detail;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function fetchBuildersCatalog(): Promise<BuildersCatalogResponse> {
  return apiGet<BuildersCatalogResponse>('/builders');
}

export function fetchCities(): Promise<LocationListResponse<CityGroup>> {
  return apiGet<LocationListResponse<CityGroup>>('/locations/cities');
}

export function fetchAreas(cityCode: string): Promise<LocationListResponse<AreaOption>> {
  const params = new URLSearchParams({ cityCode });
  return apiGet<LocationListResponse<AreaOption>>('/locations/areas', params);
}

export function fetchSubareas(postCode: string): Promise<LocationListResponse<SubareaOption>> {
  const params = new URLSearchParams({ postCode });
  return apiGet<LocationListResponse<SubareaOption>>('/locations/subareas', params);
}

export function resolveLocationByCoordinates(
  lat: number,
  lng: number,
  zoom: number
): Promise<ResolvedLocation> {
  const params = new URLSearchParams({
    lat: lat.toFixed(5),
    lng: lng.toFixed(5),
    zoom: String(Math.round(zoom)),
  });
  return apiGet<ResolvedLocation>('/locations/resolve', params);
}
