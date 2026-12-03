import type { SVGProps } from 'react';

export interface ShoppingBagIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

export function CustomShoppingBagIcon({ size = '1em', ...props }: ShoppingBagIconProps) {
  const width = typeof size === 'number' ? Math.round(size * 1.25) : '1.25em';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={size}
      viewBox="0 0 28 22"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="miter"
      strokeMiterlimit={10}
      aria-hidden="true"
      {...props}
    >
      <rect x="1.5" y="3" width="25" height="4.5" />
      <rect x="3" y="7.5" width="22" height="11.5" />
      <line x1="8" y1="12" x2="20" y2="12" />
      <line x1="10" y1="15" x2="18" y2="15" />
    </svg>
  );
}
