import React from 'react';

interface TabButtonProps {
  isActive: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}

export function TabButton({ isActive, label, count, onClick }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 border-r px-2 py-3 text-[11px] font-black tracking-[0.15em] uppercase transition-colors last:border-r-0 sm:gap-2 sm:px-4 sm:text-xs ${
        isActive
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-background text-foreground-subtle hover:bg-background-muted hover:text-foreground'
      }`}
    >
      <span className="flex skew-x-[12deg] items-center justify-center gap-1.5 truncate">
        <span className="truncate">{label}</span>
        {count !== undefined && (
          <span
            className={`text-[10px] font-black tabular-nums ${
              isActive ? 'opacity-75' : 'opacity-60'
            }`}
          >
            ({count})
          </span>
        )}
      </span>
    </button>
  );
}
