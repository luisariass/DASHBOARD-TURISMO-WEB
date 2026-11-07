import type { LatLngBoundsExpression, LatLngTuple } from 'leaflet';

// Límites geográficos aproximados (bounding box) y centro de cada departamento
// del Caribe colombiano. Se usan para encuadrar el mapa de densidad sobre la
// zona correcta (fitBounds) en lugar de centrar en el primer punto recibido.
//
// bounds: [[sur, oeste], [norte, este]]  (formato Leaflet)
export interface DepartmentGeo {
  center: LatLngTuple;
  bounds: LatLngBoundsExpression;
}

// Las claves coinciden EXACTAMENTE con los nombres usados por la API / useDepartamentos.
export const DEPARTMENT_GEO: Record<string, DepartmentGeo> = {
  'Atlántico': {
    center: [10.75, -74.92],
    bounds: [
      [10.25, -75.12],
      [11.1, -74.72],
    ],
  },
  'Bolívar': {
    center: [9.0, -74.6],
    bounds: [
      [7.0, -75.42],
      [10.8, -73.9],
    ],
  },
  'Córdoba': {
    center: [8.4, -75.75],
    bounds: [
      [7.35, -76.65],
      [9.45, -74.8],
    ],
  },
  'Sucre': {
    center: [9.15, -75.0],
    bounds: [
      [8.15, -75.75],
      [10.15, -74.3],
    ],
  },
  'Magdalena': {
    center: [10.2, -74.25],
    bounds: [
      [8.9, -74.95],
      [11.55, -73.55],
    ],
  },
  'La Guajira': {
    center: [11.7, -72.25],
    bounds: [
      [10.85, -73.45],
      [12.55, -71.05],
    ],
  },
  'Cesar': {
    center: [9.35, -73.55],
    bounds: [
      [7.75, -74.25],
      [10.95, -72.85],
    ],
  },
  'Archipiélago De San Andrés Providencia Y Santa Catalina': {
    center: [12.9, -81.55],
    bounds: [
      [12.4, -81.8],
      [13.45, -81.3],
    ],
  },
};

// Encuadre por defecto: región Caribe completa.
export const CARIBE_BOUNDS: LatLngBoundsExpression = [
  [7.0, -82.0],
  [13.5, -71.0],
];

export function getDepartmentGeo(dep?: string): DepartmentGeo | undefined {
  if (!dep) return undefined;
  return DEPARTMENT_GEO[dep];
}

