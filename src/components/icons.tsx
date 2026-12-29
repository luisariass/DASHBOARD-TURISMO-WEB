import React from 'react';

type IconProps = {
  size?: number;
  className?: string;
};

// Set de iconos outline consistente (stroke = currentColor) para todo el dashboard.
function base(size: number, className: string | undefined, children: React.ReactNode) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const OverviewIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ));

export const MapIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14" />
      <path d="M15 6v14" />
    </>
  ));

export const TableIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18" />
      <path d="M3 14h18" />
      <path d="M9 9v11" />
    </>
  ));

export const PinIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ));

export const UsersIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 6.1" />
      <path d="M17.5 14.4A5.5 5.5 0 0 1 20.5 19" />
    </>
  ));

export const ChatIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M4 5h16v11H8l-4 3V5Z" />
      <path d="M8 9.5h8" />
      <path d="M8 12.5h5" />
    </>
  ));

export const StarIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, (
    <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.2l5.9-.9L12 3Z" />
  ));

export const SearchIcon = ({ size = 18, className }: IconProps) =>
  base(size, className, (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </>
  ));

export const ChevronIcon = ({ size = 20, className }: IconProps) =>
  base(size, className, <path d="m9 6 6 6-6 6" />);

export const MenuIcon = ({ size = 22, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </>
  ));

export const CloseIcon = ({ size = 22, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ));

export const PalmIcon = ({ size = 22, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M12 21v-9" />
      <path d="M12 12c0-3 2.5-5 5.5-4.5C15.5 6 14 8 12 12Z" />
      <path d="M12 12c0-3-2.5-5-5.5-4.5C8.5 6 10 8 12 12Z" />
      <path d="M12 12c1.5-2.6 4-3.4 6-2.4C16.2 10.5 14 11 12 12Z" />
      <path d="M12 12c-1.5-2.6-4-3.4-6-2.4C7.8 10.5 10 11 12 12Z" />
      <path d="M9 21h6" />
    </>
  ));

export const GlobeIcon = ({ size = 18, className }: IconProps) =>
  base(size, className, (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.5 2.5 15 0 18C9.5 18.5 9.5 5.5 12 3Z" />
    </>
  ));

export const GridIcon = ({ size = 16, className }: IconProps) =>
  base(size, className, (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ));

export const ListIcon = ({ size = 16, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ));

export const SortIcon = ({ size = 13, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="m8 9 4-4 4 4" />
      <path d="m16 15-4 4-4-4" />
    </>
  ));

export const CalendarIcon = ({ size = 13, className }: IconProps) =>
  base(size, className, (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4" />
      <path d="M8 3v4" />
      <path d="M3 10h18" />
    </>
  ));

export const ArrowRightIcon = ({ size = 15, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>
  ));

export const DownloadIcon = ({ size = 15, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </>
  ));

export const TrashIcon = ({ size = 13, className }: IconProps) =>
  base(size, className, (
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
    </>
  ));

