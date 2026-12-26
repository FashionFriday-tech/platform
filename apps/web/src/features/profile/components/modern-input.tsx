import React from 'react';

import { CheckCircleIcon, LoaderIcon } from '@ff/ui';

interface ModernInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  actionLabel?: string;
  onAction?: () => Promise<void> | void;
  isLoading?: boolean;
  isVerified?: boolean;
  icon?: React.ReactNode;
}

export const ModernInput = ({
  label,
  value,
  onChange,
  type = 'text',
  actionLabel,
  onAction,
  isLoading,
  isVerified,
}: ModernInputProps) => (
  <div className="w-full space-y-1.5">
    <div className="flex items-center justify-between px-1">
      <label className="text-foreground-subtle text-[10px] font-black tracking-widest uppercase">
        {label}
      </label>
      {isVerified && (
        <span className="flex items-center gap-1 text-[10px] font-black tracking-widest text-emerald-500 uppercase">
          <CheckCircleIcon size={12} /> VERIFIED
        </span>
      )}
    </div>
    <div className="px-1.5">
      <div
        className={`group bg-background relative flex -skew-x-[12deg] items-center rounded-border border transition-all duration-200 focus-within:border-foreground focus-within:ring-1 focus-within:ring-foreground/30 ${
          isVerified ? 'border-emerald-500/50 opacity-85' : 'border-border hover:border-foreground/50'
        }`}
      >
        <input
          type={type}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
          }}
          disabled={isVerified}
          className={`text-foreground w-full skew-x-[12deg] bg-transparent py-3 pl-4 font-mono text-xs font-bold tracking-wide transition-all outline-none sm:text-sm ${
            actionLabel ? 'pr-24' : 'pr-4'
          }`}
        />
        {onAction && !isVerified && (
          <button
            type="button"
            onClick={() => {
              void onAction();
            }}
            disabled={isLoading ?? !value}
            className="bg-foreground text-background mr-1.5 flex h-8 min-w-20 shrink-0 items-center justify-center rounded-border px-4 text-[10px] font-black tracking-widest uppercase transition-all hover:opacity-90 disabled:opacity-30"
          >
            <span className="flex skew-x-[12deg] items-center justify-center">
              {isLoading ? <LoaderIcon className="animate-spin" size={14} /> : actionLabel}
            </span>
          </button>
        )}
        {isVerified && (
          <CheckCircleIcon
            size={18}
            className="mr-3.5 shrink-0 skew-x-[12deg] text-emerald-500"
          />
        )}
      </div>
    </div>
  </div>
);
