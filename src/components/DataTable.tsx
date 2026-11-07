import React, { useMemo, useState } from 'react';
import { SearchIcon } from '@/components/icons';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/States';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
  // Texto plano usado para búsqueda/orden (por defecto usa row[key]).
  getValue?: (row: T) => string;
}

interface DataTableProps<T extends Record<string, any>> {
  rows: T[];
  columns: Column<T>[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  maxRows?: number;
}

// Tabla presentacional reutilizable con búsqueda, contador y estados de datos.
export function DataTable<T extends Record<string, any>>({
  rows,
  columns,
  isLoading = false,
  isError = false,
  onRetry,
  searchable = true,
  searchPlaceholder = 'Buscar…',
  emptyMessage = 'No hay registros disponibles para este departamento.',
  maxRows = 100,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');

  const valueFor = (row: T, col: Column<T>): string => {
    if (col.getValue) return col.getValue(row);
    const raw = row[col.key];
    return raw == null ? '' : String(raw);
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((row) =>
      columns.some((col) => valueFor(row, col).toLowerCase().includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, columns, query]);

  if (isError) {
    return (
      <ErrorState
        message="Ocurrió un problema al obtener esta información. Revisa tu conexión e inténtalo de nuevo."
        onRetry={onRetry}
      />
    );
  }

  if (isLoading) {
    return <TableSkeleton rows={6} />;
  }

  const visible = filtered.slice(0, maxRows);

  return (
    <div>
      <div className="table-toolbar">
        <span className="table-count">
          {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
          {query && rows.length !== filtered.length ? ` de ${rows.length}` : ''}
        </span>
        {searchable && rows.length > 0 && (
          <div className="search-box">
            <SearchIcon className="search-icon" size={16} />
            <input
              className="search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Sin coincidencias"
          message={`No encontramos resultados para "${query}".`}
        />
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, idx) => (
                <tr key={idx}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row) : valueFor(row, col) || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

