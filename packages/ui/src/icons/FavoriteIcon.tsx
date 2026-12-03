import type { SVGProps } from 'react';

export interface FavoriteIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

const HEART_PATH = 'M12 8L8.5 4.5H5.5L1.5 10.5L12 20L22.5 10.5L18.5 4.5H15.5Z';

export function CustomHeartIcon({ size = '1em', ...props }: FavoriteIconProps) {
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
      <path d={HEART_PATH} />
    </svg>
  );
}

export function CustomHeartFilledIcon({ size = '1em', ...props }: FavoriteIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="miter"
      strokeMiterlimit={10}
      aria-hidden="true"
      {...props}
    >
      <path d={HEART_PATH} />
    </svg>
  );
}
