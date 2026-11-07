import React from 'react';

// Tarjeta de KPI reutilizable para el dashboard.
// La métrica es el elemento más prominente; el icono es de apoyo, no protagonista.
type StatCardProps = {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  hint?: string;
  variant?: 'primary' | 'accent';
  className?: string;
};

export function StatCard({
  icon,
  value,
  label,
  hint,
  variant = 'primary',
  className = '',
}: StatCardProps) {
  return (
    <div className={`stat-card ${className}`}>
      <div className="stat-card-top">
        <div className={`stat-icon ${variant === 'accent' ? 'accent' : ''}`}>{icon}</div>
        {hint && <span className="stat-trend">{hint}</span>}
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

