import React, { useEffect, useMemo, useState } from 'react';
import { ChevronIcon, SearchIcon, SortIcon } from '@/components/icons';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/States';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
  /** Texto plano usado para búsqueda/orden por defecto. */
  getValue?: (row: T) => string;
  /** Habilita ordenamiento al hacer clic en el encabezado. */
  sortable?: boolean;
  /** Valor numérico o textual usado al ordenar; si se omite, usa getValue / row[key]. */
  sortValue?: (row: T) => string | number | null | undefined;
}

type SortDirection = 'asc' | 'desc';

interface SortState {
  key: string;
  direction: SortDirection;
}

interface DataTableProps<T extends Record<string, any>> {
  rows: T[];
  columns: Column<T>[];
  getRowKey?: (row: T, index: number) => string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  emptyTitle?: string;
  emptyAction?: React.ReactNode;
  /** Si se define, se muestra un indicador de conteo personalizado en la barra superior. */
  metaLabel?: string;
  /** Cantidad de filas por página. 0 desactiva la paginación. */
  pageSize?: number;
  /** Callback opcional al seleccionar una fila (clic o teclado). */
  onRowClick?: (row: T) => void;
  /** Ordenamiento inicial opcional. */
  defaultSort?: SortState;
}

function compareValues(
  a: string | number | null | undefined,
  b: string | number | null | undefined,
  direction: SortDirection,
): number {
  const aEmpty = a == null || a === '';
  const bEmpty = b == null || b === '';
  if (aEmpty && bEmpty) return 0;
  // Valores vacíos siempre al final, independientemente de la dirección
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  const mult = direction === 'asc' ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') {
    return (a - b) * mult;
  }
  return String(a).localeCompare(String(b), 'es', { sensitivity: 'base' }) * mult;
}

// Tabla presentacional reutilizable con búsqueda, ordenamiento, paginación y selección de filas.
export function DataTable<T extends Record<string, any>>({
  rows,
  columns,
  getRowKey,
  isLoading = false,
  isError = false,
  onRetry,
  searchable = true,
  searchPlaceholder = 'Buscar…',
  emptyMessage = 'No hay registros disponibles para este departamento.',
  emptyTitle,
  emptyAction,
  metaLabel,
  pageSize = 20,
  onRowClick,
  defaultSort,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortState | null>(defaultSort ?? null);
  const [page, setPage] = useState(1);

  const valueFor = (row: T, col: Column<T>): string => {
    if (col.getValue) return col.getValue(row);
    const raw = row[col.key];
    return raw == null ? '' : String(raw);
  };

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((row) =>
      columns.some((col) => valueFor(row, col).toLowerCase().includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, columns, query, searchable]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return filtered;

    return [...filtered].sort((rowA, rowB) => {
      const aVal = col.sortValue ? col.sortValue(rowA) : valueFor(rowA, col);
      const bVal = col.sortValue ? col.sortValue(rowB) : valueFor(rowB, col);
      return compareValues(aVal, bVal, sort.direction);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, columns, sort]);

  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const visible = useMemo(() => {
    if (pageSize <= 0) return sorted;
    const start = (safePage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safePage, pageSize]);

  const handleSortToggle = (key: string) => {
    setPage(1);
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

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

  const showToolbar = searchable || Boolean(metaLabel);
  const startIdx = sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(safePage * pageSize, sorted.length);

  return (
    <div>
      {showToolbar && (
        <div className="table-toolbar">
          <span className="table-count">
            {metaLabel ?? (
              <>
                {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
                {query && rows.length !== filtered.length ? ` de ${rows.length}` : ''}
              </>
            )}
          </span>
          {searchable && rows.length > 0 && (
            <div className="search-box">
              <SearchIcon className="search-icon" size={16} />
              <input
                className="search-input"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
            </div>
          )}
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState title={emptyTitle} message={emptyMessage} action={emptyAction} />
      ) : sorted.length === 0 ? (
        <EmptyState
          title="Sin coincidencias"
          message={`No encontramos resultados para "${query}".`}
        />
      ) : (
        <>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  {columns.map((col) => {
                    const isSorted = sort?.key === col.key;
                    const ariaSort = col.sortable
                      ? isSorted
                        ? sort.direction === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                      : undefined;

                    return (
                      <th key={col.key} aria-sort={ariaSort}>
                        {col.sortable ? (
                          <button
                            type="button"
                            className={`th-sort-btn ${isSorted ? 'active' : ''}`}
                            onClick={() => handleSortToggle(col.key)}
                          >
                            <span>{col.label}</span>
                            <SortIcon size={13} className="th-sort-icon" />
                            {isSorted && (
                              <span className="sr-only">
                                {sort.direction === 'asc'
                                  ? 'ordenado ascendente'
                                  : 'ordenado descendente'}
                              </span>
                            )}
                          </button>
                        ) : (
                          col.label
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visible.map((row, idx) => {
                  const rowKey = getRowKey ? getRowKey(row, idx) : String(idx);
                  return (
                    <tr
                      key={rowKey}
                      className={onRowClick ? 'table-row-clickable' : undefined}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                    >
                      {columns.map((col, colIdx) => {
                        const cellContent = col.render
                          ? col.render(row)
                          : valueFor(row, col) || '—';

                        return (
                          <td key={col.key}>
                            {onRowClick && colIdx === 0 ? (
                              <button
                                type="button"
                                className="table-row-action-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRowClick(row);
                                }}
                              >
                                {cellContent}
                              </button>
                            ) : (
                              cellContent
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pageSize > 0 && sorted.length > pageSize && (
            <nav className="table-pagination" aria-label="Paginación de tabla">
              <span className="pagination-info">
                Mostrando {startIdx}–{endIdx} de {sorted.length}
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => setPage((p) => Math.max(1, Math.min(p, totalPages) - 1))}
                  disabled={safePage === 1}
                  aria-label="Página anterior"
                >
                  <ChevronIcon size={14} className="pagination-chev-prev" />
                  <span>Anterior</span>
                </button>
                <span className="pagination-page">
                  Página {safePage} de {totalPages}
                </span>
                <button
                  type="button"
                  className="pagination-btn"
                  onClick={() => setPage((p) => Math.min(totalPages, Math.min(p, totalPages) + 1))}
                  disabled={safePage === totalPages}
                  aria-label="Página siguiente"
                >
                  <span>Siguiente</span>
                  <ChevronIcon size={14} />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
