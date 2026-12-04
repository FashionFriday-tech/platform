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
      <circle cx="12" cy="7.5" r="4.5" />
      <path d="M2.5 21L6.5 14.5H17.5L21.5 21" />
    </svg>
  );
}
