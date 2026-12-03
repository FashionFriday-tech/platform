import type { SVGProps } from 'react';

export interface FavoriteIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

const HEART_PATH = 'M12 8.2L8.8 5H6.2L2.5 10.5L12 20L21.5 10.5L17.8 5H15.2Z';

export function CustomHeartIcon({ size = '1em', ...props }: FavoriteIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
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
      strokeWidth={2.1}
      strokeLinejoin="miter"
      strokeMiterlimit={10}
      aria-hidden="true"
      {...props}
    >
      <path d={HEART_PATH} />
    </svg>
  );
}
