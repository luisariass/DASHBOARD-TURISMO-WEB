import React from 'react';
import { StarIcon } from '@/components/icons';

interface RatingBadgeProps {
  value?: number | null;
  /** Escala de referencia (5 para Google, 10 para Foursquare). Omitir si no aplica. */
  scale?: 5 | 10;
  className?: string;
}

/**
 * Badge reutilizable de calificación numérica con escala explícita y color
 * semántico según umbral proporcional (≥ 80 % verde, < 80 % ámbar).
 */
export function RatingBadge({ value, scale, className = '' }: RatingBadgeProps) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return <span className={`cell-muted ${className}`.trim()}>—</span>;
  }

  const formatted = value.toFixed(1);
  let variant = 'badge-info';
  if (scale === 5) {
    variant = value >= 4 ? 'badge-success' : 'badge-warning';
  } else if (scale === 10) {
    variant = value >= 8 ? 'badge-success' : 'badge-warning';
  }

  const srText = scale
    ? `Calificación ${formatted} sobre ${scale}`
    : `Puntaje ${formatted}`;

  return (
    <span className={`badge ${variant} ${className}`.trim()}>
      <span className="sr-only">{srText}</span>
      <StarIcon size={12} />
      <span aria-hidden="true">{formatted}</span>
      {scale && (
        <span className="rating-scale" aria-hidden="true">
          /{scale}
        </span>
      )}
    </span>
  );
}
