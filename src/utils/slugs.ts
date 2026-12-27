import { departamentosCaribe } from '@/hooks/useApi';

// Mapeo explícito entre el nombre exacto de la API y su slug canónico para la URL
const DEPARTMENT_SLUG_BY_NAME: Record<string, string> = {
  'Atlántico': 'atlantico',
  'Bolívar': 'bolivar',
  'Córdoba': 'cordoba',
  'Sucre': 'sucre',
  'Magdalena': 'magdalena',
  'La Guajira': 'la-guajira',
  'Cesar': 'cesar',
  'Archipiélago De San Andrés Providencia Y Santa Catalina': 'san-andres',
};

const DEPARTMENT_NAME_BY_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(DEPARTMENT_SLUG_BY_NAME).map(([name, slug]) => [slug, name]),
);

/**
 * Normaliza un texto (departamento o municipio) a un slug limpio para URL:
 * sin tildes, en minúsculas y separado por guiones.
 */
export function toSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Convierte el nombre exacto de un departamento al slug canónico de la URL.
 * Ej.: 'Archipiélago De San Andrés Providencia Y Santa Catalina' -> 'san-andres'.
 */
export function departmentToSlug(name: string): string {
  return DEPARTMENT_SLUG_BY_NAME[name] ?? toSlug(name);
}

/**
 * Convierte el slug de la URL al nombre exacto que espera la API.
 * Acepta tanto los slugs canónicos ('atlantico', 'san-andres') como el nombre
 * completo slugificado o variantes con tildes/mayúsculas.
 */
export function slugToDepartment(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  const normalized = toSlug(slug);
  if (!normalized) return undefined;

  return (
    DEPARTMENT_NAME_BY_SLUG[normalized] ??
    departamentosCaribe.find((dep) => toSlug(dep) === normalized)
  );
}

/**
 * Convierte un nombre de municipio en un slug para la URL.
 */
export function municipalityToSlug(name: string): string {
  return toSlug(name);
}

/**
 * Resuelve el slug de un municipio al nombre exacto devuelto por la API
 * dentro de la lista de municipios del departamento activo.
 */
export function slugToMunicipality(
  slug: string | undefined,
  municipalities: string[],
): string | undefined {
  if (!slug) return undefined;
  const normalized = toSlug(slug);
  if (!normalized) return undefined;

  return municipalities.find((mun) => toSlug(mun) === normalized);
}
