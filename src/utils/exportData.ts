import { toSlug } from '@/utils/slugs';

export type ExportFormat = 'csv' | 'json';

export interface ExportColumn<T> {
  key: string;
  label: string;
  /** Si es true, se incluye por defecto y al elegir columnas mínimas. */
  essential?: boolean;
  getValue: (row: T) => string | number | null | undefined;
}

export interface ExportTemplate {
  id: string;
  name: string;
  datasetKey: string;
  columnKeys: string[];
  format: ExportFormat;
}

const STORAGE_KEY = 'turismo_caribe_export_templates_v1';

/**
 * Escapa una celda CSV según RFC 4180 y protege contra inyección de fórmulas
 * en hojas de cálculo (Excel / Sheets) cuando el texto inicia con =, +, - o @.
 */
export function escapeCsvCell(raw: string | number | null | undefined): string {
  if (raw == null) return '';

  let value = String(raw);
  const isNumeric = typeof raw === 'number' && Number.isFinite(raw);
  if (!isNumeric && /^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }

  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCsvContent<T>(
  rows: T[],
  columns: ExportColumn<T>[],
): string {
  const header = columns.map((col) => escapeCsvCell(col.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((col) => escapeCsvCell(col.getValue(row))).join(','),
  );
  // BOM UTF-8 para que Microsoft Excel reconozca tildes y ñ automáticamente
  return `\uFEFF${[header, ...lines].join('\r\n')}`;
}

export function buildJsonContent<T>(
  rows: T[],
  columns: ExportColumn<T>[],
): string {
  const payload = rows.map((row) => {
    const obj: Record<string, string | number | null> = {};
    for (const col of columns) {
      const val = col.getValue(row);
      obj[col.label] = val ?? null;
    }
    return obj;
  });
  return JSON.stringify(payload, null, 2);
}

export function buildExportFilename(
  departamento: string,
  datasetKey: string,
  format: ExportFormat,
): string {
  const date = new Date().toISOString().slice(0, 10);
  const depSlug = toSlug(departamento) || 'caribe';
  const datasetSlug = toSlug(datasetKey) || 'datos';
  return `turismo-${depSlug}-${datasetSlug}-${date}.${format}`;
}

export function downloadExportFile<T>(
  rows: T[],
  columns: ExportColumn<T>[],
  format: ExportFormat,
  filename: string,
): void {
  const content =
    format === 'csv'
      ? buildCsvContent(rows, columns)
      : buildJsonContent(rows, columns);

  const mime =
    format === 'csv'
      ? 'text/csv;charset=utf-8;'
      : 'application/json;charset=utf-8;';

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function loadExportTemplates(datasetKey: string): ExportTemplate[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ExportTemplate =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        item.datasetKey === datasetKey &&
        Array.isArray(item.columnKeys) &&
        (item.format === 'csv' || item.format === 'json'),
    );
  } catch {
    return [];
  }
}

function readAllTemplates(): ExportTemplate[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExportTemplate(template: Omit<ExportTemplate, 'id'>): ExportTemplate[] {
  const all = readAllTemplates();
  const created: ExportTemplate = {
    ...template,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  };
  const next = [...all, created];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Si localStorage está bloqueado o lleno, devolvemos sin interrumpir
  }
  return next.filter((t) => t.datasetKey === template.datasetKey);
}

export function deleteExportTemplate(id: string, datasetKey: string): ExportTemplate[] {
  const next = readAllTemplates().filter((t) => t.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Sin acción si localStorage no está disponible
  }
  return next.filter((t) => t.datasetKey === datasetKey);
}
