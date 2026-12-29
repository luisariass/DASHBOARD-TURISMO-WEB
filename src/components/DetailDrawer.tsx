import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '@/components/icons';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface DetailDrawerProps {
  open: boolean;
  eyebrow?: string;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** 'drawer' para panel lateral de detalle; 'modal' para ventana centrada con fondo difuminado. */
  variant?: 'drawer' | 'modal';
  /** Permite un ancho mayor cuando el drawer muestra tablas o vistas previas. */
  wide?: boolean;
  /** Etiqueta accesible para el botón de cerrar. */
  closeLabel?: string;
}

/**
 * Superficie superpuesta accesible (drawer lateral o modal centrado) montada
 * mediante portal en document.body para cubrir toda la ventana incluso si un
 * ancestro define transform (por ejemplo .view-enter).
 */
export function DetailDrawer({
  open,
  eyebrow,
  title,
  onClose,
  children,
  footer,
  variant = 'drawer',
  wide = false,
  closeLabel,
}: DetailDrawerProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useFocusTrap(open, panelRef, onClose, closeBtnRef);

  if (!open) return null;

  const isModal = variant === 'modal';
  const resolvedCloseLabel =
    closeLabel ?? (isModal ? 'Cerrar ventana' : 'Cerrar detalle');

  return createPortal(
    <div className={`drawer-root ${isModal ? 'drawer-root-modal' : ''}`.trim()}>
      <div
        className={`drawer-backdrop ${isModal ? 'drawer-backdrop-modal' : ''}`.trim()}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className={[
          'drawer-panel',
          isModal ? 'drawer-panel-modal' : '',
          !isModal && wide ? 'drawer-panel-wide' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="drawer-header">
          <div className="drawer-header-text">
            {eyebrow && <span className="drawer-eyebrow">{eyebrow}</span>}
            <h2 id={titleId} className="drawer-title">
              {title}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label={resolvedCloseLabel}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="drawer-body">{children}</div>

        {footer && <div className="drawer-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
