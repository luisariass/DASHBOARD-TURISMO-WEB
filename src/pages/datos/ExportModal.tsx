import React, { useEffect, useMemo, useState } from 'react';
import { DetailDrawer } from '@/components/DetailDrawer';
import { DownloadIcon, TrashIcon } from '@/components/icons';
import {
  buildExportFilename,
  deleteExportTemplate,
  downloadExportFile,
  ExportColumn,
  ExportFormat,
  ExportTemplate,
  loadExportTemplates,
  saveExportTemplate,
} from '@/utils/exportData';

interface ExportModalProps<T> {
  open: boolean;
  onClose: () => void;
  departamento: string;
  datasetKey: string;
  datasetLabel: string;
  rows: T[];
  columns: ExportColumn<T>[];
  hasActiveFilters: boolean;
}

/**
 * Modal centrado con fondo difuminado para configurar y descargar reportes
 * (CSV / JSON) de forma independiente al flujo de exploración de DatosPage.
 */
export function ExportModal<T>({
  open,
  onClose,
  departamento,
  datasetKey,
  datasetLabel,
  rows,
  columns,
  hasActiveFilters,
}: ExportModalProps<T>) {
  const allKeys = useMemo(() => columns.map((c) => c.key), [columns]);
  const essentialKeys = useMemo(() => {
    const essentials = columns.filter((c) => c.essential).map((c) => c.key);
    return essentials.length > 0 ? essentials : allKeys;
  }, [columns, allKeys]);

  const [selectedKeys, setSelectedKeys] = useState<string[]>(allKeys);
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [templates, setTemplates] = useState<ExportTemplate[]>([]);
  const [templateName, setTemplateName] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Sincroniza columnas y plantillas al abrir o cambiar de pestaña/fuente
  useEffect(() => {
    if (!open) return;
    setSelectedKeys(allKeys);
    setFormat('csv');
    setTemplateName('');
    setStatusMessage(null);
    setTemplates(loadExportTemplates(datasetKey));
  }, [open, datasetKey, allKeys]);

  const activeColumns = useMemo(
    () => columns.filter((c) => selectedKeys.includes(c.key)),
    [columns, selectedKeys],
  );

  const previewRows = useMemo(() => rows.slice(0, 6), [rows]);

  const toggleColumn = (key: string) => {
    setStatusMessage(null);
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleApplyTemplate = (tpl: ExportTemplate) => {
    const validKeys = tpl.columnKeys.filter((k) => allKeys.includes(k));
    if (validKeys.length > 0) {
      setSelectedKeys(validKeys);
    }
    setFormat(tpl.format);
    setStatusMessage(`Plantilla «${tpl.name}» aplicada.`);
  };

  const handleSaveTemplate = () => {
    const trimmed = templateName.trim();
    if (!trimmed || activeColumns.length === 0) return;
    const next = saveExportTemplate({
      name: trimmed,
      datasetKey,
      columnKeys: selectedKeys,
      format,
    });
    setTemplates(next);
    setTemplateName('');
    setStatusMessage(`Plantilla «${trimmed}» guardada.`);
  };

  const handleDeleteTemplate = (id: string) => {
    setTemplates(deleteExportTemplate(id, datasetKey));
  };

  const handleDownload = () => {
    if (rows.length === 0 || activeColumns.length === 0) return;
    setIsGenerating(true);
    setStatusMessage(null);

    try {
      const filename = buildExportFilename(departamento, datasetKey, format);
      downloadExportFile(rows, activeColumns, format, filename);
      setStatusMessage(
        `Archivo «${filename}» descargado (${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}).`,
      );
    } catch {
      setStatusMessage('No pudimos generar el archivo. Intenta nuevamente.');
    } finally {
      setIsGenerating(false);
    }
  };

  const canDownload = rows.length > 0 && activeColumns.length > 0 && !isGenerating;

  return (
    <DetailDrawer
      open={open}
      variant="modal"
      eyebrow={`Exportar reporte · ${departamento}`}
      title={datasetLabel}
      closeLabel="Cerrar exportador"
      onClose={onClose}
      footer={
        <div className="export-footer-bar">
          <span className="export-footer-summary">
            {rows.length.toLocaleString('es-CO')}{' '}
            {rows.length === 1 ? 'fila' : 'filas'} · {activeColumns.length}{' '}
            {activeColumns.length === 1 ? 'columna' : 'columnas'}
          </span>
          <div className="export-footer-actions">
            <button
              type="button"
              className="explorer-clear-btn"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="retry-btn drawer-primary-link"
              onClick={handleDownload}
              disabled={!canDownload}
            >
              <DownloadIcon size={15} />
              <span>{isGenerating ? 'Generando…' : `Descargar ${format.toUpperCase()}`}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="export-modal-grid">
        {/* Columna izquierda: configuración del reporte */}
        <div className="export-modal-col">
          <section className="export-section">
            <div className="export-scope-card">
              <div>
                <div className="export-scope-title">Fuente: {datasetLabel}</div>
                <p className="export-scope-sub">
                  {hasActiveFilters
                    ? 'Se exportarán únicamente los registros filtrados.'
                    : 'Se exportará toda la muestra cargada para este departamento.'}
                </p>
              </div>
              <span className="badge badge-primary">
                {rows.length.toLocaleString('es-CO')}{' '}
                {rows.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>
          </section>

          <section className="export-section">
            <h3 className="detail-section-title">Plantillas guardadas</h3>
            {templates.length > 0 && (
              <div className="export-templates-list">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="export-template-chip">
                    <button
                      type="button"
                      className="export-template-apply"
                      onClick={() => handleApplyTemplate(tpl)}
                    >
                      <span>{tpl.name}</span>
                      <span className="export-template-meta">
                        {tpl.format.toUpperCase()} · {tpl.columnKeys.length} col.
                      </span>
                    </button>
                    <button
                      type="button"
                      className="export-template-del"
                      onClick={() => handleDeleteTemplate(tpl.id)}
                      aria-label={`Eliminar plantilla ${tpl.name}`}
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="export-save-row">
              <label htmlFor="export-template-name" className="sr-only">
                Nombre de nueva plantilla
              </label>
              <input
                id="export-template-name"
                type="text"
                className="export-input"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Guardar selección actual como plantilla…"
                maxLength={40}
              />
              <button
                type="button"
                className="explorer-clear-btn"
                onClick={handleSaveTemplate}
                disabled={!templateName.trim() || activeColumns.length === 0}
              >
                Guardar
              </button>
            </div>
          </section>

          <section className="export-section">
            <div className="export-section-head">
              <h3 className="detail-section-title">Columnas a incluir</h3>
              <div className="export-quick-links">
                <button
                  type="button"
                  className="inline-link-btn"
                  onClick={() => setSelectedKeys(allKeys)}
                >
                  Todas
                </button>
                <button
                  type="button"
                  className="inline-link-btn"
                  onClick={() => setSelectedKeys(essentialKeys)}
                >
                  Mínimas
                </button>
              </div>
            </div>

            <div className="export-columns-grid">
              {columns.map((col) => {
                const checked = selectedKeys.includes(col.key);
                const id = `export-col-${datasetKey}-${col.key}`;
                return (
                  <label key={col.key} htmlFor={id} className="export-col-option">
                    <input
                      id={id}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleColumn(col.key)}
                    />
                    <span>{col.label}</span>
                  </label>
                );
              })}
            </div>
            {activeColumns.length === 0 && (
              <p className="export-validation-msg">
                Selecciona al menos una columna para poder descargar el archivo.
              </p>
            )}
          </section>

          <section className="export-section">
            <fieldset className="export-fieldset">
              <legend className="detail-section-title">Formato de archivo</legend>
              <div className="export-format-grid">
                <label className={`export-format-card ${format === 'csv' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name={`export-format-${datasetKey}`}
                    value="csv"
                    className="sr-only"
                    checked={format === 'csv'}
                    onChange={() => setFormat('csv')}
                  />
                  <strong>CSV (Excel)</strong>
                  <span>Compatible con Excel y Sheets (UTF-8 con tildes)</span>
                </label>
                <label className={`export-format-card ${format === 'json' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name={`export-format-${datasetKey}`}
                    value="json"
                    className="sr-only"
                    checked={format === 'json'}
                    onChange={() => setFormat('json')}
                  />
                  <strong>JSON</strong>
                  <span>Estructurado para análisis técnico o APIs</span>
                </label>
              </div>
            </fieldset>
          </section>
        </div>

        {/* Columna derecha: vista previa en vivo y estado */}
        <div className="export-modal-col export-modal-preview-col">
          <section className="export-section">
            <h3 className="detail-section-title">
              Vista previa ({previewRows.length} de {rows.length})
            </h3>
            {rows.length === 0 ? (
              <p className="state-text">
                No hay filas disponibles para exportar con los filtros actuales.
              </p>
            ) : activeColumns.length === 0 ? (
              <p className="state-text">
                Activa al menos una columna para previsualizar el archivo.
              </p>
            ) : (
              <div className="export-preview-wrap">
                <table className="export-preview-table">
                  <thead>
                    <tr>
                      {activeColumns.map((col) => (
                        <th key={col.key}>{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {activeColumns.map((col) => {
                          const val = col.getValue(row);
                          return (
                            <td key={col.key}>
                              {val == null || val === '' ? '—' : String(val)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {statusMessage && (
            <div className="export-status-banner" role="status" aria-live="polite">
              {statusMessage}
            </div>
          )}
        </div>
      </div>
    </DetailDrawer>
  );
}
