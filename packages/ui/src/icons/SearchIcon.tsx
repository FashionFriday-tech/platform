import type { SVGProps } from 'react';

export interface SearchIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

export function CustomSearchIcon({ size = '1em', ...props }: SearchIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="miter"
      strokeMiterlimit={10}
      aria-hidden="true"
      {...props}
    >
      <circle cx="10.5" cy="10.5" r="8" />
      <line x1="16.15" y1="16.15" x2="20.5" y2="20.5" />
    </svg>
  );
}

export function CustomSearchListIcon({ size = '1em', ...props }: SearchIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="miter"
      strokeMiterlimit={10}
      aria-hidden="true"
      {...props}
    >
      <line x1="3" y1="6" x2="9" y2="6" />
      <line x1="3" y1="12" x2="9" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
      <circle cx="15" cy="8.5" r="5" />
      <line x1="18.6" y1="12.1" x2="21" y2="14.5" />
    </svg>
  );
}
