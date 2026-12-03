import type { SVGProps } from 'react';

export interface UserIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

export function CustomUserIcon({ size = '1em', ...props }: UserIconProps) {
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
      <circle cx="12" cy="7.5" r="4" />
      <path d="M4 21L7.5 15H16.5L20 21" />
    </svg>
  );
}
